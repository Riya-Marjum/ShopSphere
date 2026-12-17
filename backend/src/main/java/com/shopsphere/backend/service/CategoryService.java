package com.shopsphere.backend.service;

import com.shopsphere.backend.dto.request.CategoryRequest;
import com.shopsphere.backend.dto.response.CategoryResponse;
import com.shopsphere.backend.entity.Category;
import com.shopsphere.backend.exception.BadRequestException;
import com.shopsphere.backend.exception.DuplicateResourceException;
import com.shopsphere.backend.exception.ResourceNotFoundException;
import com.shopsphere.backend.repository.CategoryRepository;
import com.shopsphere.backend.repository.ProductRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CategoryService {

    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;
    private final DtoMapper dtoMapper;

    public CategoryService(
            CategoryRepository categoryRepository,
            ProductRepository productRepository,
            DtoMapper dtoMapper) {
        this.categoryRepository = categoryRepository;
        this.productRepository = productRepository;
        this.dtoMapper = dtoMapper;
    }

    public List<CategoryResponse> getAllCategories() {
        return categoryRepository.findAll().stream()
                .map(dtoMapper::toCategoryResponse)
                .toList();
    }

    public CategoryResponse getCategoryById(Long id) {
        Category category = findCategoryEntity(id);
        return dtoMapper.toCategoryResponse(category);
    }

    @Transactional
    public CategoryResponse createCategory(CategoryRequest request) {
        String name = request.getName().trim();
        if (categoryRepository.existsByNameIgnoreCase(name)) {
            throw new DuplicateResourceException("Category '" + name + "' already exists");
        }
        Category category = new Category(name, request.getDescription());
        return dtoMapper.toCategoryResponse(categoryRepository.save(category));
    }

    @Transactional
    public CategoryResponse updateCategory(Long id, CategoryRequest request) {
        Category category = findCategoryEntity(id);
        String newName = request.getName().trim();
        categoryRepository.findByNameIgnoreCase(newName)
                .filter(existing -> !existing.getId().equals(id))
                .ifPresent(existing -> {
                    throw new DuplicateResourceException("Category '" + newName + "' already exists");
                });

        category.setName(newName);
        category.setDescription(request.getDescription());
        return dtoMapper.toCategoryResponse(categoryRepository.save(category));
    }

    @Transactional
    public void deleteCategory(Long id) {
        Category category = findCategoryEntity(id);
        if (productRepository.existsByCategoryId(id)) {
            throw new BadRequestException("Cannot delete category that still contains products");
        }
        categoryRepository.delete(category);
    }

    public Category findCategoryEntity(Long id) {
        return categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found with id: " + id));
    }
}
