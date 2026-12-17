package com.shopsphere.backend.service;

import com.shopsphere.backend.dto.request.CartItemRequest;
import com.shopsphere.backend.dto.request.UpdateCartItemRequest;
import com.shopsphere.backend.dto.response.CartResponse;
import com.shopsphere.backend.entity.Cart;
import com.shopsphere.backend.entity.CartItem;
import com.shopsphere.backend.entity.Product;
import com.shopsphere.backend.entity.User;
import com.shopsphere.backend.exception.InsufficientStockException;
import com.shopsphere.backend.exception.ResourceNotFoundException;
import com.shopsphere.backend.repository.CartItemRepository;
import com.shopsphere.backend.repository.CartRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CartService {

    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final AuthService authService;
    private final ProductService productService;
    private final DtoMapper dtoMapper;

    public CartService(
            CartRepository cartRepository,
            CartItemRepository cartItemRepository,
            AuthService authService,
            ProductService productService,
            DtoMapper dtoMapper) {
        this.cartRepository = cartRepository;
        this.cartItemRepository = cartItemRepository;
        this.authService = authService;
        this.productService = productService;
        this.dtoMapper = dtoMapper;
    }

    @Transactional
    public CartResponse getCart(String userEmail) {
        Cart cart = getOrCreateCart(userEmail);
        return dtoMapper.toCartResponse(cart);
    }

    @Transactional
    public CartResponse addToCart(String userEmail, CartItemRequest request) {
        Cart cart = getOrCreateCart(userEmail);
        Product product = productService.findProductEntity(request.getProductId());

        if (product.getStockQuantity() <= 0) {
            throw new InsufficientStockException("Product '" + product.getName() + "' is out of stock");
        }

        CartItem item = cartItemRepository.findByCartIdAndProductId(cart.getId(), product.getId())
                .orElse(null);

        int newQuantity = (item != null ? item.getQuantity() : 0) + request.getQuantity();
        if (newQuantity > product.getStockQuantity()) {
            throw new InsufficientStockException(
                    "Requested quantity (" + newQuantity + ") exceeds available stock (" + product.getStockQuantity() + ")");
        }

        if (item == null) {
            item = new CartItem(cart, product, request.getQuantity());
            cart.getItems().add(item);
        } else {
            item.setQuantity(newQuantity);
        }

        Cart savedCart = cartRepository.save(cart);
        return dtoMapper.toCartResponse(savedCart);
    }

    @Transactional
    public CartResponse updateCartItem(String userEmail, Long itemId, UpdateCartItemRequest request) {
        Cart cart = getOrCreateCart(userEmail);
        CartItem item = findOwnedCartItem(cart, itemId);
        Product product = item.getProduct();

        if (request.getQuantity() > product.getStockQuantity()) {
            throw new InsufficientStockException(
                    "Requested quantity (" + request.getQuantity() + ") exceeds available stock (" + product.getStockQuantity() + ")");
        }

        item.setQuantity(request.getQuantity());
        Cart savedCart = cartRepository.save(cart);
        return dtoMapper.toCartResponse(savedCart);
    }

    @Transactional
    public CartResponse removeCartItem(String userEmail, Long itemId) {
        Cart cart = getOrCreateCart(userEmail);
        CartItem item = findOwnedCartItem(cart, itemId);
        cart.getItems().remove(item);
        Cart savedCart = cartRepository.save(cart);
        return dtoMapper.toCartResponse(savedCart);
    }

    @Transactional
    public void clearCart(String userEmail) {
        Cart cart = getOrCreateCart(userEmail);
        cart.getItems().clear();
        cartRepository.save(cart);
    }

    public Cart getOrCreateCart(String userEmail) {
        User user = authService.getUserByEmail(userEmail);
        return cartRepository.findByUserId(user.getId())
                .orElseGet(() -> cartRepository.save(new Cart(user)));
    }

    private CartItem findOwnedCartItem(Cart cart, Long itemId) {
        return cart.getItems().stream()
                .filter(i -> i.getId().equals(itemId))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Cart item not found with id: " + itemId));
    }
}
