package com.shopsphere.backend.service;

import com.shopsphere.backend.dto.response.AdminDashboardResponse;
import com.shopsphere.backend.dto.response.OrderResponse;
import com.shopsphere.backend.entity.Role;
import com.shopsphere.backend.repository.OrderRepository;
import com.shopsphere.backend.repository.ProductRepository;
import com.shopsphere.backend.repository.UserRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminService {

    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final OrderRepository orderRepository;
    private final DtoMapper dtoMapper;

    public AdminService(
            ProductRepository productRepository,
            UserRepository userRepository,
            OrderRepository orderRepository,
            DtoMapper dtoMapper) {
        this.productRepository = productRepository;
        this.userRepository = userRepository;
        this.orderRepository = orderRepository;
        this.dtoMapper = dtoMapper;
    }

    @Transactional(readOnly = true)
    public AdminDashboardResponse getDashboardSummary() {
        long totalProducts = productRepository.count();
        long totalCustomers = userRepository.countByRole(Role.CUSTOMER);
        long totalOrders = orderRepository.count();
        List<OrderResponse> recentOrders = orderRepository.findTop5ByOrderByCreatedAtDesc().stream()
                .map(dtoMapper::toOrderResponse)
                .toList();

        return new AdminDashboardResponse(totalProducts, totalCustomers, totalOrders, recentOrders);
    }
}
