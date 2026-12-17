package com.shopsphere.backend.controller;

import com.shopsphere.backend.dto.request.CartItemRequest;
import com.shopsphere.backend.dto.request.UpdateCartItemRequest;
import com.shopsphere.backend.dto.response.CartResponse;
import com.shopsphere.backend.service.CartService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Shopping cart endpoints scoped to the authenticated ShopSphere user.
 */
@RestController
@RequestMapping("/api/cart")
@Tag(name = "Shopping Cart", description = "Manage items in the signed-in user's shopping cart")
public class CartController {

    private final CartService cartService;

    public CartController(CartService cartService) {
        this.cartService = cartService;
    }

    @GetMapping
    @Operation(summary = "Retrieve the current user's shopping cart")
    public ResponseEntity<CartResponse> viewCart(Authentication auth) {
        return ResponseEntity.ok(cartService.getCart(auth.getName()));
    }

    @PostMapping("/items")
    @Operation(summary = "Add a product and quantity to the cart")
    public ResponseEntity<CartResponse> addItemToCart(
            Authentication auth,
            @Valid @RequestBody CartItemRequest payload) {
        return ResponseEntity.ok(cartService.addToCart(auth.getName(), payload));
    }

    @PutMapping("/items/{itemId}")
    @Operation(summary = "Change the quantity of an item already in the cart")
    public ResponseEntity<CartResponse> changeItemQuantity(
            Authentication auth,
            @PathVariable("itemId") Long itemId,
            @Valid @RequestBody UpdateCartItemRequest payload) {
        return ResponseEntity.ok(cartService.updateCartItem(auth.getName(), itemId, payload));
    }

    @DeleteMapping("/items/{itemId}")
    @Operation(summary = "Remove a single item from the cart")
    public ResponseEntity<CartResponse> deleteItemFromCart(
            Authentication auth,
            @PathVariable("itemId") Long itemId) {
        return ResponseEntity.ok(cartService.removeCartItem(auth.getName(), itemId));
    }

    @DeleteMapping
    @Operation(summary = "Empty all items from the current user's cart")
    public ResponseEntity<Void> emptyCart(Authentication auth) {
        cartService.clearCart(auth.getName());
        return ResponseEntity.noContent().build();
    }
}
