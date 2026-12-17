package com.shopsphere.backend.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.shopsphere.backend.dto.request.LoginRequest;
import com.shopsphere.backend.dto.request.RegisterRequest;
import com.shopsphere.backend.dto.response.AuthResponse;
import com.shopsphere.backend.dto.response.UserResponse;
import com.shopsphere.backend.entity.Role;
import com.shopsphere.backend.entity.User;
import com.shopsphere.backend.exception.DuplicateResourceException;
import com.shopsphere.backend.exception.ResourceNotFoundException;
import com.shopsphere.backend.repository.UserRepository;
import com.shopsphere.backend.security.JwtUtil;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtUtil jwtUtil;

    @Mock
    private AuthenticationManager authenticationManager;

    @Mock
    private DtoMapper dtoMapper;

    @InjectMocks
    private AuthService authService;

    private User sampleCustomer;
    private UserResponse sampleUserResponse;

    @BeforeEach
    void initFixtures() {
        sampleCustomer = new User("Priya Nair", "priya@shopsphere.test", "encoded-hash", Role.CUSTOMER);
        sampleCustomer.setId(42L);
        sampleUserResponse = new UserResponse(42L, "Priya Nair", "priya@shopsphere.test", Role.CUSTOMER, null);
    }

    @Test
    void registerCreatesCustomerAndReturnsToken() {
        RegisterRequest req = new RegisterRequest();
        req.setName("  Priya Nair  ");
        req.setEmail("Priya@ShopSphere.Test");
        req.setPassword("PlainPass123");

        when(userRepository.existsByEmail("priya@shopsphere.test")).thenReturn(false);
        when(passwordEncoder.encode("PlainPass123")).thenReturn("encoded-hash");
        when(userRepository.save(any(User.class))).thenReturn(sampleCustomer);
        when(jwtUtil.generateToken(sampleCustomer)).thenReturn("signed-jwt-token");
        when(dtoMapper.toUserResponse(sampleCustomer)).thenReturn(sampleUserResponse);

        AuthResponse result = authService.register(req);

        assertThat(result.getToken()).isEqualTo("signed-jwt-token");
        assertThat(result.getUser().getEmail()).isEqualTo("priya@shopsphere.test");
        assertThat(result.getUser().getRole()).isEqualTo(Role.CUSTOMER);
        verify(passwordEncoder).encode("PlainPass123");
    }

    @Test
    void registerRejectsExistingEmail() {
        RegisterRequest req = new RegisterRequest();
        req.setName("Duplicate User");
        req.setEmail("priya@shopsphere.test");
        req.setPassword("Pass1234");

        when(userRepository.existsByEmail("priya@shopsphere.test")).thenReturn(true);

        assertThatThrownBy(() -> authService.register(req))
                .isInstanceOf(DuplicateResourceException.class)
                .hasMessageContaining("already exists");
    }

    @Test
    void loginAuthenticatesCredentialsAndIssuesJwt() {
        LoginRequest req = new LoginRequest();
        req.setEmail("PRIYA@shopsphere.test");
        req.setPassword("PlainPass123");

        when(userRepository.findByEmail("priya@shopsphere.test")).thenReturn(Optional.of(sampleCustomer));
        when(jwtUtil.generateToken(sampleCustomer)).thenReturn("login-jwt-token");
        when(dtoMapper.toUserResponse(sampleCustomer)).thenReturn(sampleUserResponse);

        AuthResponse response = authService.login(req);

        verify(authenticationManager).authenticate(
                new UsernamePasswordAuthenticationToken("priya@shopsphere.test", "PlainPass123")
        );
        assertThat(response.getToken()).isEqualTo("login-jwt-token");
        assertThat(response.getUser().getName()).isEqualTo("Priya Nair");
    }

    @Test
    void getUserByEmailThrowsWhenMissing() {
        when(userRepository.findByEmail("missing@shopsphere.test")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> authService.getUserByEmail("missing@shopsphere.test"))
                .isInstanceOf(ResourceNotFoundException.class);
    }
}
