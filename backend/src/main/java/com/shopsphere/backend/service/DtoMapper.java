package com.shopsphere.backend.service;

import com.shopsphere.backend.dto.response.CartItemResponse;
import com.shopsphere.backend.dto.response.CartResponse;
import com.shopsphere.backend.dto.response.CategoryResponse;
import com.shopsphere.backend.dto.response.OrderItemResponse;
import com.shopsphere.backend.dto.response.OrderResponse;
import com.shopsphere.backend.dto.response.PaymentResponse;
import com.shopsphere.backend.dto.response.ProductResponse;
import com.shopsphere.backend.dto.response.UserResponse;
import com.shopsphere.backend.entity.Cart;
import com.shopsphere.backend.entity.CartItem;
import com.shopsphere.backend.entity.Category;
import com.shopsphere.backend.entity.Order;
import com.shopsphere.backend.entity.OrderItem;
import com.shopsphere.backend.entity.Payment;
import com.shopsphere.backend.entity.Product;
import com.shopsphere.backend.entity.User;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class DtoMapper {

    private final String razorpayKeyId;

    public DtoMapper(@Value("${app.payment.razorpay.key-id:}") String razorpayKeyId) {
        this.razorpayKeyId = razorpayKeyId;
    }

    public UserResponse toUserResponse(User user) {
        return new UserResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole(),
                user.getCreatedAt()
        );
    }

    public CategoryResponse toCategoryResponse(Category category) {
        return new CategoryResponse(category.getId(), category.getName(), category.getDescription());
    }

    public ProductResponse toProductResponse(Product product) {
        ProductResponse dto = new ProductResponse();
        dto.setId(product.getId());
        dto.setName(product.getName());
        dto.setDescription(product.getDescription());
        dto.setPrice(product.getPrice());
        dto.setStockQuantity(product.getStockQuantity());
        dto.setImageUrl(product.getImageUrl());
        dto.setCategoryId(product.getCategory().getId());
        dto.setCategoryName(product.getCategory().getName());
        dto.setCreatedAt(product.getCreatedAt());
        dto.setUpdatedAt(product.getUpdatedAt());
        return dto;
    }

    public CartResponse toCartResponse(Cart cart) {
        List<CartItemResponse> items = cart.getItems().stream()
                .map(this::toCartItemResponse)
                .toList();

        BigDecimal totalAmount = items.stream()
                .map(CartItemResponse::getSubtotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        int totalItems = items.stream()
                .mapToInt(CartItemResponse::getQuantity)
                .sum();

        CartResponse response = new CartResponse();
        response.setId(cart.getId());
        response.setItems(items);
        response.setTotalAmount(totalAmount);
        response.setTotalItems(totalItems);
        return response;
    }

    public CartItemResponse toCartItemResponse(CartItem item) {
        Product product = item.getProduct();
        BigDecimal subtotal = product.getPrice().multiply(BigDecimal.valueOf(item.getQuantity()));

        CartItemResponse dto = new CartItemResponse();
        dto.setId(item.getId());
        dto.setProductId(product.getId());
        dto.setProductName(product.getName());
        dto.setProductImageUrl(product.getImageUrl());
        dto.setUnitPrice(product.getPrice());
        dto.setQuantity(item.getQuantity());
        dto.setAvailableStock(product.getStockQuantity());
        dto.setSubtotal(subtotal);
        return dto;
    }

    public OrderResponse toOrderResponse(Order order) {
        OrderResponse dto = new OrderResponse();
        dto.setId(order.getId());
        dto.setOrderNumber(order.getOrderNumber());
        dto.setCustomerName(order.getUser().getName());
        dto.setCustomerEmail(order.getUser().getEmail());
        dto.setTotalAmount(order.getTotalAmount());
        dto.setStatus(order.getStatus());
        dto.setShippingAddress(order.getShippingAddress());
        dto.setPhone(order.getPhone());
        dto.setItems(order.getItems().stream().map(this::toOrderItemResponse).toList());
        dto.setPayment(order.getPayment() != null ? toPaymentResponse(order.getPayment()) : null);
        dto.setCreatedAt(order.getCreatedAt());
        dto.setUpdatedAt(order.getUpdatedAt());
        return dto;
    }

    public OrderItemResponse toOrderItemResponse(OrderItem item) {
        OrderItemResponse dto = new OrderItemResponse();
        dto.setId(item.getId());
        dto.setProductId(item.getProduct().getId());
        dto.setProductName(item.getProductName());
        dto.setUnitPrice(item.getUnitPrice());
        dto.setQuantity(item.getQuantity());
        dto.setSubtotal(item.getSubtotal());
        return dto;
    }

    public PaymentResponse toPaymentResponse(Payment payment) {
        PaymentResponse dto = new PaymentResponse();
        dto.setId(payment.getId());
        dto.setOrderId(payment.getOrder().getId());
        dto.setProvider(payment.getProvider());
        dto.setGatewayOrderId(payment.getGatewayOrderId());
        dto.setTransactionReference(payment.getTransactionReference());
        dto.setAmount(payment.getAmount());
        dto.setCurrency(payment.getCurrency());
        dto.setStatus(payment.getStatus());
        dto.setFailureReason(payment.getFailureReason());
        dto.setMockMode("RAZORPAY_MOCK".equals(payment.getProvider()));
        dto.setRazorpayKeyId("RAZORPAY".equals(payment.getProvider()) ? razorpayKeyId : null);
        dto.setUpdatedAt(payment.getUpdatedAt());
        return dto;
    }
}
