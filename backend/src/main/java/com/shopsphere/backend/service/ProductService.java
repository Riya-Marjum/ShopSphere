package com.shopsphere.backend.service;

import com.shopsphere.backend.dto.request.ProductRequest;
import com.shopsphere.backend.dto.response.ProductResponse;
import com.shopsphere.backend.entity.Category;
import com.shopsphere.backend.entity.Product;
import com.shopsphere.backend.exception.BadRequestException;
import com.shopsphere.backend.exception.ResourceNotFoundException;
import com.shopsphere.backend.repository.CartItemRepository;
import com.shopsphere.backend.repository.OrderItemRepository;
import com.shopsphere.backend.repository.ProductRepository;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProductService {

    private static final Logger log = LoggerFactory.getLogger(ProductService.class);

    private final ProductRepository productRepository;
    private final CategoryService categoryService;
    private final OrderItemRepository orderItemRepository;
    private final CartItemRepository cartItemRepository;
    private final DtoMapper dtoMapper;

    public ProductService(
            ProductRepository productRepository,
            CategoryService categoryService,
            OrderItemRepository orderItemRepository,
            CartItemRepository cartItemRepository,
            DtoMapper dtoMapper) {
        this.productRepository = productRepository;
        this.categoryService = categoryService;
        this.orderItemRepository = orderItemRepository;
        this.cartItemRepository = cartItemRepository;
        this.dtoMapper = dtoMapper;
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> getProducts(String search, Long categoryId) {
        String trimmedSearch = (search != null && !search.isBlank()) ? search.trim() : null;
        List<Product> products;

        if (categoryId != null && trimmedSearch != null) {
            products = productRepository.findByCategoryIdAndNameContainingIgnoreCase(categoryId, trimmedSearch);
        } else if (categoryId != null) {
            products = productRepository.findByCategoryId(categoryId);
        } else if (trimmedSearch != null) {
            products = productRepository.findByNameContainingIgnoreCase(trimmedSearch);
        } else {
            products = productRepository.findAll();
        }

        return products.stream().map(dtoMapper::toProductResponse).toList();
    }

    @Transactional(readOnly = true)
    public ProductResponse getProductById(Long id) {
        return dtoMapper.toProductResponse(findProductEntity(id));
    }

    @Transactional
    public ProductResponse createProduct(ProductRequest request) {
        Category category = categoryService.findCategoryEntity(request.getCategoryId());
        Product product = new Product(
                request.getName().trim(),
                request.getDescription().trim(),
                request.getPrice(),
                request.getStockQuantity(),
                request.getImageUrl(),
                category
        );
        Product saved = productRepository.save(product);
        log.info("Created product: {} (id={})", saved.getName(), saved.getId());
        return dtoMapper.toProductResponse(saved);
    }

    @Transactional
    public ProductResponse updateProduct(Long id, ProductRequest request) {
        Product product = findProductEntity(id);
        Category category = categoryService.findCategoryEntity(request.getCategoryId());

        product.setName(request.getName().trim());
        product.setDescription(request.getDescription().trim());
        product.setPrice(request.getPrice());
        product.setStockQuantity(request.getStockQuantity());
        product.setImageUrl(request.getImageUrl());
        product.setCategory(category);

        Product saved = productRepository.save(product);
        log.info("Updated product: {} (id={})", saved.getName(), saved.getId());
        return dtoMapper.toProductResponse(saved);
    }

    @Transactional
    public void deleteProduct(Long id) {
        Product product = findProductEntity(id);
        if (orderItemRepository.existsByProductId(id)) {
            throw new BadRequestException("Cannot delete product that belongs to existing orders; set stock to 0 instead");
        }
        if (cartItemRepository.existsByProductId(id)) {
            throw new BadRequestException("Cannot delete product currently present in customer carts");
        }
        productRepository.delete(product);
        log.info("Deleted product id={}", id);
    }

    public Product findProductEntity(Long id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with id: " + id));
    }
}
