package com.shopsphere.backend.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.shopsphere.backend.dto.request.PaymentVerifyRequest;
import com.shopsphere.backend.dto.response.PaymentResponse;
import com.shopsphere.backend.entity.Order;
import com.shopsphere.backend.entity.OrderStatus;
import com.shopsphere.backend.entity.Payment;
import com.shopsphere.backend.entity.PaymentStatus;
import com.shopsphere.backend.entity.Role;
import com.shopsphere.backend.entity.User;
import com.shopsphere.backend.exception.BadRequestException;
import com.shopsphere.backend.exception.ResourceNotFoundException;
import com.shopsphere.backend.exception.UnauthorizedException;
import com.shopsphere.backend.repository.OrderRepository;
import com.shopsphere.backend.repository.PaymentRepository;
import java.math.BigDecimal;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Map;
import java.util.UUID;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PaymentService {

    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);

    private final PaymentRepository paymentRepository;
    private final OrderRepository orderRepository;
    private final AuthService authService;
    private final DtoMapper dtoMapper;
    private final ObjectMapper objectMapper;
    private final String razorpayKeyId;
    private final String razorpayKeySecret;
    private final HttpClient httpClient = HttpClient.newHttpClient();

    public PaymentService(
            PaymentRepository paymentRepository,
            OrderRepository orderRepository,
            AuthService authService,
            DtoMapper dtoMapper,
            ObjectMapper objectMapper,
            @Value("${app.payment.razorpay.key-id:}") String razorpayKeyId,
            @Value("${app.payment.razorpay.key-secret:}") String razorpayKeySecret) {
        this.paymentRepository = paymentRepository;
        this.orderRepository = orderRepository;
        this.authService = authService;
        this.dtoMapper = dtoMapper;
        this.objectMapper = objectMapper;
        this.razorpayKeyId = razorpayKeyId != null ? razorpayKeyId.trim() : "";
        this.razorpayKeySecret = razorpayKeySecret != null ? razorpayKeySecret.trim() : "";
    }

    public boolean isMockMode() {
        return razorpayKeyId.isEmpty() || razorpayKeySecret.isEmpty();
    }

    @Transactional
    public Payment createPendingPayment(Order order) {
        Payment payment = new Payment();
        payment.setOrder(order);
        payment.setAmount(order.getTotalAmount());
        payment.setCurrency("INR");
        payment.setStatus(PaymentStatus.PENDING);

        if (isMockMode()) {
            payment.setProvider("RAZORPAY_MOCK");
            payment.setGatewayOrderId("order_mock_" + shortUuid());
        } else {
            payment.setProvider("RAZORPAY");
            payment.setGatewayOrderId(createRazorpayOrder(order));
        }

        return paymentRepository.save(payment);
    }

    @Transactional
    public PaymentResponse initiateOrGetPayment(Long orderId, String userEmail) {
        Order order = getAuthorizedOrder(orderId, userEmail);
        if (order.getStatus() == OrderStatus.CANCELLED) {
            throw new BadRequestException("Cannot initiate payment for a cancelled order");
        }

        Payment payment = paymentRepository.findByOrderId(orderId)
                .orElseGet(() -> createPendingPayment(order));

        if (payment.getStatus() == PaymentStatus.SUCCESS) {
            throw new BadRequestException("Payment has already been completed for this order");
        }

        if (payment.getStatus() == PaymentStatus.FAILED) {
            payment.setStatus(PaymentStatus.PENDING);
            payment.setFailureReason(null);
            payment.setGatewayOrderId(isMockMode() ? "order_mock_" + shortUuid() : createRazorpayOrder(order));
            payment = paymentRepository.save(payment);
        }

        return dtoMapper.toPaymentResponse(payment);
    }

    @Transactional
    public PaymentResponse verifyPayment(String userEmail, PaymentVerifyRequest request) {
        Order order = getAuthorizedOrder(request.getOrderId(), userEmail);
        if (order.getStatus() == OrderStatus.CANCELLED) {
            throw new BadRequestException("Cannot process payment for a cancelled order");
        }

        Payment payment = paymentRepository.findByOrderId(order.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Payment record not found for order: " + order.getId()));

        if (payment.getStatus() == PaymentStatus.SUCCESS) {
            throw new BadRequestException("Payment has already been completed for this order");
        }

        if (!request.isSimulateSuccess()) {
            payment.setStatus(PaymentStatus.FAILED);
            payment.setTransactionReference(null);
            payment.setFailureReason(
                    request.getFailureReason() != null && !request.getFailureReason().isBlank()
                            ? request.getFailureReason().trim()
                            : "Payment failed in sandbox simulation"
            );
            Payment saved = paymentRepository.save(payment);
            log.warn("Payment FAILED for order {}: {}", order.getOrderNumber(), saved.getFailureReason());
            return dtoMapper.toPaymentResponse(saved);
        }

        if ("RAZORPAY".equals(payment.getProvider()) && !isMockMode()) {
            validateRazorpaySignature(payment.getGatewayOrderId(), request.getTransactionReference(), request.getSignature());
        }

        String txRef = (request.getTransactionReference() != null && !request.getTransactionReference().isBlank())
                ? request.getTransactionReference().trim()
                : "pay_mock_" + shortUuid();

        payment.setStatus(PaymentStatus.SUCCESS);
        payment.setTransactionReference(txRef);
        payment.setFailureReason(null);

        if (order.getStatus() == OrderStatus.PLACED) {
            order.setStatus(OrderStatus.CONFIRMED);
            orderRepository.save(order);
        }

        Payment saved = paymentRepository.save(payment);
        log.info("Payment SUCCESS for order {} (txRef={})", order.getOrderNumber(), txRef);
        return dtoMapper.toPaymentResponse(saved);
    }

    private Order getAuthorizedOrder(Long orderId, String userEmail) {
        User user = authService.getUserByEmail(userEmail);
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with id: " + orderId));
        boolean isOwner = order.getUser().getId().equals(user.getId());
        boolean isAdmin = user.getRole() == Role.ADMIN;
        if (!isOwner && !isAdmin) {
            throw new UnauthorizedException("You are not authorized to pay for this order");
        }
        return order;
    }

    private String createRazorpayOrder(Order order) {
        try {
            long amountInPaise = order.getTotalAmount().multiply(BigDecimal.valueOf(100)).longValueExact();
            String payload = objectMapper.writeValueAsString(Map.of(
                    "amount", amountInPaise,
                    "currency", "INR",
                    "receipt", order.getOrderNumber()
            ));
            String credentials = Base64.getEncoder().encodeToString(
                    (razorpayKeyId + ":" + razorpayKeySecret).getBytes(StandardCharsets.UTF_8)
            );
            HttpRequest httpRequest = HttpRequest.newBuilder()
                    .uri(URI.create("https://api.razorpay.com/v1/orders"))
                    .header("Authorization", "Basic " + credentials)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(payload))
                    .build();

            HttpResponse<String> response = httpClient.send(httpRequest, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new BadRequestException("Razorpay test order creation failed with status: " + response.statusCode());
            }
            JsonNode json = objectMapper.readTree(response.body());
            return json.get("id").asText();
        } catch (BadRequestException ex) {
            throw ex;
        } catch (Exception ex) {
            log.error("Failed to create Razorpay test order: {}", ex.getMessage());
            throw new BadRequestException("Unable to initiate Razorpay test payment: " + ex.getMessage());
        }
    }

    private void validateRazorpaySignature(String gatewayOrderId, String paymentId, String signature) {
        if (paymentId == null || paymentId.isBlank() || signature == null || signature.isBlank()) {
            throw new BadRequestException("Missing Razorpay payment verification parameters");
        }
        try {
            String data = gatewayOrderId + "|" + paymentId;
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(razorpayKeySecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] hash = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            String expectedSignature = HexFormat.of().formatHex(hash);
            if (!expectedSignature.equals(signature)) {
                throw new BadRequestException("Invalid Razorpay payment signature");
            }
        } catch (BadRequestException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new BadRequestException("Failed to verify Razorpay signature");
        }
    }

    private String shortUuid() {
        return UUID.randomUUID().toString().replace("-", "").substring(0, 12);
    }
}
