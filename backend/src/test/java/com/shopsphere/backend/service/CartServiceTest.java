package com.shopsphere.backend.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.shopsphere.backend.dto.request.CartItemRequest;
import com.shopsphere.backend.dto.request.UpdateCartItemRequest;
import com.shopsphere.backend.dto.response.CartResponse;
import com.shopsphere.backend.entity.Cart;
import com.shopsphere.backend.entity.CartItem;
import com.shopsphere.backend.entity.Category;
import com.shopsphere.backend.entity.Product;
import com.shopsphere.backend.entity.Role;
import com.shopsphere.backend.entity.User;
import com.shopsphere.backend.exception.InsufficientStockException;
import com.shopsphere.backend.repository.CartItemRepository;
import com.shopsphere.backend.repository.CartRepository;
import java.math.BigDecimal;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class CartServiceTest {

    @Mock
    private CartRepository cartRepository;

    @Mock
    private CartItemRepository cartItemRepository;

    @Mock
    private AuthService authService;

    @Mock
    private ProductService productService;

    @Mock
    private DtoMapper dtoMapper;

    @InjectMocks
    private CartService cartService;

    private User customer;
    private Cart cart;
    private Product keyboard;

    @BeforeEach
    void initFixtures() {
        customer = new User("Rohan Verma", "rohan@shopsphere.test", "hash", Role.CUSTOMER);
        customer.setId(5L);

        cart = new Cart(customer);
        cart.setId(11L);

        Category tech = new Category("Tech", "Devices");
        keyboard = new Product("Keyboard", "Tactile keyboard", new BigDecimal("1999.00"), 4, null, tech);
        keyboard.setId(22L);
    }

    @Test
    void addToCartAddsNewItemWhenStockAvailable() {
        CartItemRequest req = new CartItemRequest();
        req.setProductId(22L);
        req.setQuantity(2);

        CartResponse expected = new CartResponse();
        expected.setId(11L);
        expected.setTotalItems(2);

        when(authService.getUserByEmail("rohan@shopsphere.test")).thenReturn(customer);
        when(cartRepository.findByUserId(5L)).thenReturn(Optional.of(cart));
        when(productService.findProductEntity(22L)).thenReturn(keyboard);
        when(cartItemRepository.findByCartIdAndProductId(11L, 22L)).thenReturn(Optional.empty());
        when(cartRepository.save(cart)).thenReturn(cart);
        when(dtoMapper.toCartResponse(cart)).thenReturn(expected);

        CartResponse response = cartService.addToCart("rohan@shopsphere.test", req);

        assertThat(response.getTotalItems()).isEqualTo(2);
        assertThat(cart.getItems()).hasSize(1);
        assertThat(cart.getItems().get(0).getQuantity()).isEqualTo(2);
    }

    @Test
    void addToCartRejectsQuantityExceedingStock() {
        CartItem existing = new CartItem(cart, keyboard, 3);
        existing.setId(77L);
        cart.getItems().add(existing);

        CartItemRequest req = new CartItemRequest();
        req.setProductId(22L);
        req.setQuantity(2);

        when(authService.getUserByEmail("rohan@shopsphere.test")).thenReturn(customer);
        when(cartRepository.findByUserId(5L)).thenReturn(Optional.of(cart));
        when(productService.findProductEntity(22L)).thenReturn(keyboard);
        when(cartItemRepository.findByCartIdAndProductId(11L, 22L)).thenReturn(Optional.of(existing));

        assertThatThrownBy(() -> cartService.addToCart("rohan@shopsphere.test", req))
                .isInstanceOf(InsufficientStockException.class)
                .hasMessageContaining("exceeds available stock");
    }

    @Test
    void addToCartRejectsOutOfStockProduct() {
        keyboard.setStockQuantity(0);
        CartItemRequest req = new CartItemRequest();
        req.setProductId(22L);
        req.setQuantity(1);

        when(authService.getUserByEmail("rohan@shopsphere.test")).thenReturn(customer);
        when(cartRepository.findByUserId(5L)).thenReturn(Optional.of(cart));
        when(productService.findProductEntity(22L)).thenReturn(keyboard);

        assertThatThrownBy(() -> cartService.addToCart("rohan@shopsphere.test", req))
                .isInstanceOf(InsufficientStockException.class)
                .hasMessageContaining("out of stock");
    }

    @Test
    void updateCartItemChangesQuantityWithinStock() {
        CartItem existing = new CartItem(cart, keyboard, 1);
        existing.setId(77L);
        cart.getItems().add(existing);

        UpdateCartItemRequest req = new UpdateCartItemRequest();
        req.setQuantity(4);

        when(authService.getUserByEmail("rohan@shopsphere.test")).thenReturn(customer);
        when(cartRepository.findByUserId(5L)).thenReturn(Optional.of(cart));
        when(cartRepository.save(cart)).thenReturn(cart);
        when(dtoMapper.toCartResponse(cart)).thenReturn(new CartResponse());

        cartService.updateCartItem("rohan@shopsphere.test", 77L, req);

        assertThat(existing.getQuantity()).isEqualTo(4);
        verify(cartRepository).save(cart);
    }

    @Test
    void removeCartItemDeletesFromCart() {
        CartItem existing = new CartItem(cart, keyboard, 1);
        existing.setId(77L);
        cart.getItems().add(existing);

        when(authService.getUserByEmail("rohan@shopsphere.test")).thenReturn(customer);
        when(cartRepository.findByUserId(5L)).thenReturn(Optional.of(cart));
        when(cartRepository.save(cart)).thenReturn(cart);
        when(dtoMapper.toCartResponse(cart)).thenReturn(new CartResponse());

        cartService.removeCartItem("rohan@shopsphere.test", 77L);

        assertThat(cart.getItems()).isEmpty();
    }
}
