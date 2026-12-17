package com.shopsphere.backend.config;

import com.shopsphere.backend.entity.Category;
import com.shopsphere.backend.entity.Product;
import com.shopsphere.backend.entity.Role;
import com.shopsphere.backend.entity.User;
import com.shopsphere.backend.repository.CategoryRepository;
import com.shopsphere.backend.repository.ProductRepository;
import com.shopsphere.backend.repository.UserRepository;
import java.math.BigDecimal;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final UserRepository userRepository;
    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(
            UserRepository userRepository,
            CategoryRepository categoryRepository,
            ProductRepository productRepository,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.categoryRepository = categoryRepository;
        this.productRepository = productRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        seedUsers();
        seedCategoriesAndProducts();
    }

    private void seedUsers() {
        if (!userRepository.existsByEmail("admin@shopsphere.com")) {
            User admin = new User(
                    "ShopSphere Admin",
                    "admin@shopsphere.com",
                    passwordEncoder.encode("Admin@123"),
                    Role.ADMIN
            );
            userRepository.save(admin);
            log.info("Seeded default admin user: admin@shopsphere.com");
        }

        if (!userRepository.existsByEmail("customer@shopsphere.com")) {
            User customer = new User(
                    "Demo Customer",
                    "customer@shopsphere.com",
                    passwordEncoder.encode("Customer@123"),
                    Role.CUSTOMER
            );
            userRepository.save(customer);
            log.info("Seeded default customer user: customer@shopsphere.com");
        }
    }

    private void seedCategoriesAndProducts() {
        if (categoryRepository.count() > 0 || productRepository.count() > 0) {
            return;
        }

        Category electronics = categoryRepository.save(new Category("Electronics", "Gadgets, audio gear, and everyday tech"));
        Category fashion = categoryRepository.save(new Category("Fashion", "Apparel, footwear, and daily essentials"));
        Category homeLiving = categoryRepository.save(new Category("Home & Living", "Decor, kitchenware, and workspace items"));
        Category books = categoryRepository.save(new Category("Books", "Technical, fiction, and learning books"));
        Category sports = categoryRepository.save(new Category("Sports & Fitness", "Workout gear and outdoor accessories"));

        List<Product> products = List.of(
                new Product(
                        "Wireless Noise-Cancelling Headphones",
                        "Over-ear Bluetooth 5.3 headphones with active noise cancellation, 35-hour battery life, and USB-C fast charging.",
                        new BigDecimal("4999.00"),
                        25,
                        "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80",
                        electronics
                ),
                new Product(
                        "Mechanical Wireless Keyboard",
                        "Compact 75% tactile mechanical keyboard with warm white backlight and multi-device Bluetooth pairing.",
                        new BigDecimal("3499.00"),
                        18,
                        "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=800&q=80",
                        electronics
                ),
                new Product(
                        "Smart Fitness Watch",
                        "AMOLED fitness tracker with heart-rate monitoring, sleep insights, and 7-day battery backup.",
                        new BigDecimal("2999.00"),
                        30,
                        "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80",
                        electronics
                ),
                new Product(
                        "Classic Cotton Hoodie",
                        "Heavyweight 320 GSM combed cotton pullover hoodie in minimalist slate tone for all-season comfort.",
                        new BigDecimal("1499.00"),
                        40,
                        "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=800&q=80",
                        fashion
                ),
                new Product(
                        "Canvas Everyday Sneakers",
                        "Breathable organic canvas sneakers with cushioned EVA insoles built for daily city walking.",
                        new BigDecimal("2199.00"),
                        22,
                        "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80",
                        fashion
                ),
                new Product(
                        "Minimalist Desk Lamp",
                        "Adjustable aluminum LED desk lamp with 3 color temperatures and glare-free reading light.",
                        new BigDecimal("1799.00"),
                        15,
                        "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=800&q=80",
                        homeLiving
                ),
                new Product(
                        "Ceramic Pour-Over Coffee Set",
                        "Hand-glazed stoneware dripper and carafe set for clean, aromatic morning brews.",
                        new BigDecimal("1299.00"),
                        20,
                        "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=800&q=80",
                        homeLiving
                ),
                new Product(
                        "Clean Code & System Design Bundle",
                        "Essential software engineering hardcover set covering clean architecture, refactoring, and backend fundamentals.",
                        new BigDecimal("1599.00"),
                        35,
                        "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=800&q=80",
                        books
                ),
                new Product(
                        "Java & Spring Boot in Practice",
                        "Hands-on guide to building production REST APIs, JPA persistence, and Spring Security services.",
                        new BigDecimal("899.00"),
                        28,
                        "https://images.unsplash.com/photo-1532012197267-da84d127e765?auto=format&fit=crop&w=800&q=80",
                        books
                ),
                new Product(
                        "Non-Slip Yoga & Training Mat",
                        "6mm high-density TPE exercise mat with alignment markers and carry strap.",
                        new BigDecimal("1199.00"),
                        32,
                        "https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?auto=format&fit=crop&w=800&q=80",
                        sports
                )
        );

        productRepository.saveAll(products);
        log.info("Seeded {} categories and {} products", 5, products.size());
    }
}
