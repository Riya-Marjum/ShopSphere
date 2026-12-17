package com.shopsphere.backend.controller;

import com.shopsphere.backend.dto.request.CheckoutRequest;
import com.shopsphere.backend.dto.response.OrderResponse;
import com.shopsphere.backend.service.OrderService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

/**
 * Customer order placement and order history endpoints.
 */
@RestController
@RequestMapping("/api/orders")
@Tag(name = "Orders", description = "Place orders from the cart and review order history")
public class OrderController {

    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @PostMapping
    @Operation(summary = "Convert the current shopping cart into a placed order")
    public ResponseEntity<OrderResponse> submitOrder(
            Authentication auth,
            @Valid @RequestBody CheckoutRequest checkoutDetails) {
        OrderResponse placed = orderService.placeOrder(auth.getName(), checkoutDetails);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(placed.getId())
                .toUri();
        return ResponseEntity.created(location).body(placed);
    }

    @GetMapping("/my")
    @Operation(summary = "List orders placed by the signed-in customer")
    public ResponseEntity<List<OrderResponse>> listMyOrders(Authentication auth) {
        return ResponseEntity.ok(orderService.getMyOrders(auth.getName()));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Retrieve a specific order owned by the user or viewed by an admin")
    public ResponseEntity<OrderResponse> fetchOrderDetails(
            Authentication auth,
            @PathVariable("id") Long orderId) {
        return ResponseEntity.ok(orderService.getOrderById(orderId, auth.getName()));
    }
}
