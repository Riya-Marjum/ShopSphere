package com.shopsphere.backend.controller;

import com.shopsphere.backend.dto.request.ProductRequest;
import com.shopsphere.backend.dto.response.ProductResponse;
import com.shopsphere.backend.service.ProductService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

/**
 * REST endpoints for browsing the ShopSphere product catalog and managing products as an admin.
 */
@RestController
@RequestMapping("/api/products")
@Tag(name = "Products", description = "ShopSphere catalog browsing and administrator product management")
public class ProductController {

    private final ProductService catalogService;

    public ProductController(ProductService catalogService) {
        this.catalogService = catalogService;
    }

    @GetMapping
    @Operation(summary = "Browse products with optional name search and category filter")
    public ResponseEntity<List<ProductResponse>> browseCatalog(
            @Parameter(description = "Case-insensitive text to match against product names")
            @RequestParam(name = "search", required = false) String searchTerm,
            @Parameter(description = "Identifier of the category to filter by")
            @RequestParam(name = "categoryId", required = false) Long categoryFilterId) {
        List<ProductResponse> catalogItems = catalogService.getProducts(searchTerm, categoryFilterId);
        return ResponseEntity.ok(catalogItems);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Retrieve details for a single product")
    public ResponseEntity<ProductResponse> fetchSingleProduct(
            @PathVariable("id") Long productId) {
        ProductResponse details = catalogService.getProductById(productId);
        return ResponseEntity.ok(details);
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Add a new product to the catalog (Admin only)")
    public ResponseEntity<ProductResponse> addProduct(
            @Valid @RequestBody ProductRequest payload) {
        ProductResponse createdItem = catalogService.createProduct(payload);
        URI resourceLocation = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(createdItem.getId())
                .toUri();
        return ResponseEntity.created(resourceLocation).body(createdItem);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Modify an existing product entry (Admin only)")
    public ResponseEntity<ProductResponse> modifyProduct(
            @PathVariable("id") Long productId,
            @Valid @RequestBody ProductRequest payload) {
        ProductResponse updatedItem = catalogService.updateProduct(productId, payload);
        return ResponseEntity.ok(updatedItem);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Remove a product from the catalog (Admin only)")
    public ResponseEntity<Void> removeProduct(@PathVariable("id") Long productId) {
        catalogService.deleteProduct(productId);
        return ResponseEntity.noContent().build();
    }
}
