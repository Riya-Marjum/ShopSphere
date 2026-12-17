package com.shopsphere.backend.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.shopsphere.backend.dto.request.ProductRequest;
import com.shopsphere.backend.dto.response.ProductResponse;
import com.shopsphere.backend.entity.Category;
import com.shopsphere.backend.entity.Product;
import com.shopsphere.backend.exception.BadRequestException;
import com.shopsphere.backend.exception.ResourceNotFoundException;
import com.shopsphere.backend.repository.CartItemRepository;
import com.shopsphere.backend.repository.OrderItemRepository;
import com.shopsphere.backend.repository.ProductRepository;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class ProductServiceTest {

    @Mock
    private ProductRepository productRepository;

    @Mock
    private CategoryService categoryService;

    @Mock
    private OrderItemRepository orderItemRepository;

    @Mock
    private CartItemRepository cartItemRepository;

    @Mock
    private DtoMapper dtoMapper;

    @InjectMocks
    private ProductService productService;

    private Category electronics;
    private Product headphones;
    private ProductResponse headphonesDto;

    @BeforeEach
    void initFixtures() {
        electronics = new Category("Electronics", "Audio and tech");
        electronics.setId(1L);

        headphones = new Product(
                "Studio Headphones",
                "Clear wireless audio headset",
                new BigDecimal("2499.00"),
                12,
                "https://example.com/headphones.jpg",
                electronics
        );
        headphones.setId(10L);

        headphonesDto = new ProductResponse();
        headphonesDto.setId(10L);
        headphonesDto.setName("Studio Headphones");
        headphonesDto.setCategoryId(1L);
        headphonesDto.setPrice(new BigDecimal("2499.00"));
        headphonesDto.setStockQuantity(12);
    }

    @Test
    void createProductPersistsAndMapsResponse() {
        ProductRequest request = new ProductRequest();
        request.setName("Studio Headphones");
        request.setDescription("Clear wireless audio headset");
        request.setPrice(new BigDecimal("2499.00"));
        request.setStockQuantity(12);
        request.setImageUrl("https://example.com/headphones.jpg");
        request.setCategoryId(1L);

        when(categoryService.findCategoryEntity(1L)).thenReturn(electronics);
        when(productRepository.save(any(Product.class))).thenReturn(headphones);
        when(dtoMapper.toProductResponse(headphones)).thenReturn(headphonesDto);

        ProductResponse saved = productService.createProduct(request);

        assertThat(saved.getId()).isEqualTo(10L);
        assertThat(saved.getName()).isEqualTo("Studio Headphones");
        verify(productRepository).save(any(Product.class));
    }

    @Test
    void getProductsFiltersByCategoryAndSearch() {
        when(productRepository.findByCategoryIdAndNameContainingIgnoreCase(1L, "Studio"))
                .thenReturn(List.of(headphones));
        when(dtoMapper.toProductResponse(headphones)).thenReturn(headphonesDto);

        List<ProductResponse> results = productService.getProducts("  Studio  ", 1L);

        assertThat(results).hasSize(1);
        assertThat(results.get(0).getName()).isEqualTo("Studio Headphones");
    }

    @Test
    void updateProductAppliesChanges() {
        ProductRequest updateReq = new ProductRequest();
        updateReq.setName("Studio Headphones Pro");
        updateReq.setDescription("Updated wireless headset");
        updateReq.setPrice(new BigDecimal("2999.00"));
        updateReq.setStockQuantity(20);
        updateReq.setImageUrl("https://example.com/pro.jpg");
        updateReq.setCategoryId(1L);

        ProductResponse updatedDto = new ProductResponse();
        updatedDto.setId(10L);
        updatedDto.setName("Studio Headphones Pro");
        updatedDto.setPrice(new BigDecimal("2999.00"));

        when(productRepository.findById(10L)).thenReturn(Optional.of(headphones));
        when(categoryService.findCategoryEntity(1L)).thenReturn(electronics);
        when(productRepository.save(headphones)).thenReturn(headphones);
        when(dtoMapper.toProductResponse(headphones)).thenReturn(updatedDto);

        ProductResponse result = productService.updateProduct(10L, updateReq);

        assertThat(result.getName()).isEqualTo("Studio Headphones Pro");
        assertThat(headphones.getStockQuantity()).isEqualTo(20);
    }

    @Test
    void deleteProductRemovesUnusedProduct() {
        when(productRepository.findById(10L)).thenReturn(Optional.of(headphones));
        when(orderItemRepository.existsByProductId(10L)).thenReturn(false);
        when(cartItemRepository.existsByProductId(10L)).thenReturn(false);

        productService.deleteProduct(10L);

        verify(productRepository).delete(headphones);
    }

    @Test
    void deleteProductBlocksWhenReferencedByOrder() {
        when(productRepository.findById(10L)).thenReturn(Optional.of(headphones));
        when(orderItemRepository.existsByProductId(10L)).thenReturn(true);

        assertThatThrownBy(() -> productService.deleteProduct(10L))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("existing orders");
    }

    @Test
    void deleteProductBlocksWhenPresentInCart() {
        when(productRepository.findById(10L)).thenReturn(Optional.of(headphones));
        when(orderItemRepository.existsByProductId(10L)).thenReturn(false);
        when(cartItemRepository.existsByProductId(10L)).thenReturn(true);

        assertThatThrownBy(() -> productService.deleteProduct(10L))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("customer carts");
    }

    @Test
    void getProductByIdThrowsWhenNotFound() {
        when(productRepository.findById(999L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> productService.getProductById(999L))
                .isInstanceOf(ResourceNotFoundException.class);
    }
}
