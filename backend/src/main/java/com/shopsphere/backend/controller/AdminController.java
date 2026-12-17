package com.shopsphere.backend.controller;

import com.shopsphere.backend.dto.request.UpdateOrderStatusRequest;
import com.shopsphere.backend.dto.response.AdminDashboardResponse;
import com.shopsphere.backend.dto.response.OrderResponse;
import com.shopsphere.backend.service.AdminService;
import com.shopsphere.backend.service.OrderService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Administrator-only endpoints for store overview metrics and order fulfillment updates.
 */
@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Admin", description = "Admin dashboard summary and order status management")
public class AdminController {

    private final AdminService adminService;
    private final OrderService orderService;

    public AdminController(AdminService adminService, OrderService orderService) {
        this.adminService = adminService;
        this.orderService = orderService;
    }

    @GetMapping("/dashboard")
    @Operation(summary = "Fetch summary counts and recent orders for the admin dashboard")
    public ResponseEntity<AdminDashboardResponse> fetchDashboardOverview() {
        return ResponseEntity.ok(adminService.getDashboardSummary());
    }

    @GetMapping("/orders")
    @Operation(summary = "List every order across all customers")
    public ResponseEntity<List<OrderResponse>> listAllCustomerOrders() {
        return ResponseEntity.ok(orderService.getAllOrders());
    }

    @PutMapping("/orders/{orderId}/status")
    @Operation(summary = "Transition an order to a new fulfillment status")
    public ResponseEntity<OrderResponse> changeOrderStatus(
            @PathVariable("orderId") Long orderId,
            @Valid @RequestBody UpdateOrderStatusRequest payload) {
        return ResponseEntity.ok(orderService.updateOrderStatus(orderId, payload.getStatus()));
    }
}
