package com.shopsphere.backend.repository;

import com.shopsphere.backend.entity.Product;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProductRepository extends JpaRepository<Product, Long> {
    List<Product> findByCategoryId(Long categoryId);
    List<Product> findByNameContainingIgnoreCase(String name);
    List<Product> findByCategoryIdAndNameContainingIgnoreCase(Long categoryId, String name);
    boolean existsByCategoryId(Long categoryId);
}
