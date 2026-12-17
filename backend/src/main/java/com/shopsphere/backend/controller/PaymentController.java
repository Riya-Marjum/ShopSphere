package com.shopsphere.backend.controller;

import com.shopsphere.backend.dto.request.PaymentVerifyRequest;
import com.shopsphere.backend.dto.response.PaymentResponse;
import com.shopsphere.backend.service.PaymentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Payment sandbox endpoints supporting Razorpay test mode and mock simulation fallback.
 */
@RestController
@RequestMapping("/api/payments")
@Tag(name = "Payments", description = "Initiate and verify sandbox payments for ShopSphere orders")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @PostMapping("/orders/{orderId}/initiate")
    @Operation(summary = "Create or retrieve a pending sandbox payment session for an order")
    public ResponseEntity<PaymentResponse> startPayment(
            Authentication auth,
            @PathVariable("orderId") Long orderId) {
        return ResponseEntity.ok(paymentService.initiateOrGetPayment(orderId, auth.getName()));
    }

    @PostMapping("/verify")
    @Operation(summary = "Verify a Razorpay test payment or record a simulated sandbox outcome")
    public ResponseEntity<PaymentResponse> confirmPayment(
            Authentication auth,
            @Valid @RequestBody PaymentVerifyRequest payload) {
        return ResponseEntity.ok(paymentService.verifyPayment(auth.getName(), payload));
    }
}
