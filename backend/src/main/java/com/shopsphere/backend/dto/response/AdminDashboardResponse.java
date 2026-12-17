package com.shopsphere.backend.dto.response;

import java.util.List;

public class AdminDashboardResponse {
    private long totalProducts;
    private long totalCustomers;
    private long totalOrders;
    private List<OrderResponse> recentOrders;

    public AdminDashboardResponse() {
    }

    public AdminDashboardResponse(long totalProducts, long totalCustomers, long totalOrders, List<OrderResponse> recentOrders) {
        this.totalProducts = totalProducts;
        this.totalCustomers = totalCustomers;
        this.totalOrders = totalOrders;
        this.recentOrders = recentOrders;
    }

    public long getTotalProducts() {
        return totalProducts;
    }

    public void setTotalProducts(long totalProducts) {
        this.totalProducts = totalProducts;
    }

    public long getTotalCustomers() {
        return totalCustomers;
    }

    public void setTotalCustomers(long totalCustomers) {
        this.totalCustomers = totalCustomers;
    }

    public long getTotalOrders() {
        return totalOrders;
    }

    public void setTotalOrders(long totalOrders) {
        this.totalOrders = totalOrders;
    }

    public List<OrderResponse> getRecentOrders() {
        return recentOrders;
    }

    public void setRecentOrders(List<OrderResponse> recentOrders) {
        this.recentOrders = recentOrders;
    }
}
