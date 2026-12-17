package com.shopsphere.backend.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.shopsphere.backend.dto.request.CheckoutRequest;
import com.shopsphere.backend.dto.response.OrderResponse;
import com.shopsphere.backend.entity.Cart;
import com.shopsphere.backend.entity.CartItem;
import com.shopsphere.backend.entity.Category;
import com.shopsphere.backend.entity.Order;
import com.shopsphere.backend.entity.OrderItem;
import com.shopsphere.backend.entity.OrderStatus;
import com.shopsphere.backend.entity.Payment;
import com.shopsphere.backend.entity.Product;
import com.shopsphere.backend.entity.Role;
import com.shopsphere.backend.entity.User;
import com.shopsphere.backend.exception.BadRequestException;
import com.shopsphere.backend.exception.InsufficientStockException;
import com.shopsphere.backend.exception.UnauthorizedException;
import com.shopsphere.backend.repository.CartRepository;
import com.shopsphere.backend.repository.OrderRepository;
import com.shopsphere.backend.repository.ProductRepository;
import java.math.BigDecimal;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class OrderServiceTest {

    @Mock
    private OrderRepository orderRepository;

    @Mock
    private CartRepository cartRepository;

    @Mock
    private ProductRepository productRepository;

    @Mock
    private AuthService authService;

    @Mock
    private PaymentService paymentService;

    @Mock
    private DtoMapper dtoMapper;

    @InjectMocks
    private OrderService orderService;

    private User customer;
    private User otherCustomer;
    private Product watch;
    private Cart cart;

    @BeforeEach
    void initFixtures() {
        customer = new User("Ananya Das", "ananya@shopsphere.test", "hash", Role.CUSTOMER);
        customer.setId(1L);

        otherCustomer = new User("Other Buyer", "other@shopsphere.test", "hash", Role.CUSTOMER);
        otherCustomer.setId(2L);

        Category cat = new Category("Wearables", "Smart watches");
        watch = new Product("Smart Watch", "Fitness watch", new BigDecimal("3000.00"), 10, null, cat);
        watch.setId(50L);

        cart = new Cart(customer);
        cart.setId(8L);
        cart.getItems().add(new CartItem(cart, watch, 2));
    }

    @Test
    void placeOrderReducesStockClearsCartAndCreatesPayment() {
        CheckoutRequest checkout = new CheckoutRequest();
        checkout.setShippingAddress("22 MG Road, Bengaluru 560001");
        checkout.setPhone("9876543210");

        Payment pendingPayment = new Payment();
        pendingPayment.setGatewayOrderId("order_mock_abc123");

        when(authService.getUserByEmail("ananya@shopsphere.test")).thenReturn(customer);
        when(cartRepository.findByUserId(1L)).thenReturn(Optional.of(cart));
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> {
            Order o = inv.getArgument(0);
            o.setId(100L);
            return o;
        });
        when(paymentService.createPendingPayment(any(Order.class))).thenReturn(pendingPayment);
        when(dtoMapper.toOrderResponse(any(Order.class))).thenAnswer(inv -> {
            Order o = inv.getArgument(0);
            OrderResponse r = new OrderResponse();
            r.setId(o.getId());
            r.setOrderNumber(o.getOrderNumber());
            r.setTotalAmount(o.getTotalAmount());
            r.setStatus(o.getStatus());
            return r;
        });

        OrderResponse result = orderService.placeOrder("ananya@shopsphere.test", checkout);

        assertThat(result.getOrderNumber()).startsWith("ORD-");
        assertThat(result.getTotalAmount()).isEqualByComparingTo("6000.00");
        assertThat(result.getStatus()).isEqualTo(OrderStatus.PLACED);
        assertThat(watch.getStockQuantity()).isEqualTo(8);
        assertThat(cart.getItems()).isEmpty();
        verify(productRepository).save(watch);
        verify(cartRepository).save(cart);
    }

    @Test
    void placeOrderThrowsOnEmptyCart() {
        cart.getItems().clear();
        CheckoutRequest checkout = new CheckoutRequest();
        checkout.setShippingAddress("22 MG Road, Bengaluru 560001");
        checkout.setPhone("9876543210");

        when(authService.getUserByEmail("ananya@shopsphere.test")).thenReturn(customer);
        when(cartRepository.findByUserId(1L)).thenReturn(Optional.of(cart));

        assertThatThrownBy(() -> orderService.placeOrder("ananya@shopsphere.test", checkout))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("empty");
    }

    @Test
    void placeOrderThrowsWhenStockInsufficient() {
        watch.setStockQuantity(1);
        CheckoutRequest checkout = new CheckoutRequest();
        checkout.setShippingAddress("22 MG Road, Bengaluru 560001");
        checkout.setPhone("9876543210");

        when(authService.getUserByEmail("ananya@shopsphere.test")).thenReturn(customer);
        when(cartRepository.findByUserId(1L)).thenReturn(Optional.of(cart));

        assertThatThrownBy(() -> orderService.placeOrder("ananya@shopsphere.test", checkout))
                .isInstanceOf(InsufficientStockException.class);
    }

    @Test
    void cancelOrderRestoresProductStock() {
        Order order = new Order();
        order.setId(200L);
        order.setOrderNumber("ORD-20261217-TEST01");
        order.setStatus(OrderStatus.CONFIRMED);
        order.addItem(new OrderItem(watch, watch.getName(), watch.getPrice(), 3));

        when(orderRepository.findById(200L)).thenReturn(Optional.of(order));
        when(orderRepository.save(order)).thenReturn(order);
        when(dtoMapper.toOrderResponse(order)).thenAnswer(inv -> {
            OrderResponse r = new OrderResponse();
            r.setStatus(order.getStatus());
            return r;
        });

        OrderResponse updated = orderService.updateOrderStatus(200L, OrderStatus.CANCELLED);

        assertThat(updated.getStatus()).isEqualTo(OrderStatus.CANCELLED);
        assertThat(watch.getStockQuantity()).isEqualTo(13);
        verify(productRepository).save(watch);
    }

    @Test
    void getOrderByIdRejectsUnrelatedCustomer() {
        Order order = new Order();
        order.setId(300L);
        order.setUser(customer);

        when(authService.getUserByEmail("other@shopsphere.test")).thenReturn(otherCustomer);
        when(orderRepository.findById(300L)).thenReturn(Optional.of(order));

        assertThatThrownBy(() -> orderService.getOrderById(300L, "other@shopsphere.test"))
                .isInstanceOf(UnauthorizedException.class);
    }
}
