package com.phonestore.service;

import com.phonestore.dto.request.CategoryRequest;
import com.phonestore.dto.response.CategoryResponse;
import com.phonestore.dto.response.PageResponse;
import com.phonestore.entity.Category;
import com.phonestore.exception.ConflictException;
import com.phonestore.exception.ResourceNotFoundException;
import com.phonestore.mapper.CatalogMapper;
import com.phonestore.repository.CategoryRepository;
import com.phonestore.repository.ProductRepository;
import com.phonestore.util.PageUtil;
import com.phonestore.util.SlugUtil;
import com.phonestore.util.StringUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class CategoryService {

    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;

    @Transactional(readOnly = true)
    public List<CategoryResponse> listActive() {
        return categoryRepository.findByActiveTrueOrderByIdAsc().stream()
                .map(c -> CatalogMapper.toCategory(c, null)).toList();
    }

    @Transactional(readOnly = true)
    public PageResponse<CategoryResponse> search(String keyword, Boolean active, int page, int size) {
        var pageable = PageUtil.of(page, size, Sort.by("id"));
        return PageResponse.of(categoryRepository.search(StringUtil.blankToNull(keyword), active, pageable),
                c -> CatalogMapper.toCategory(c, productRepository.countByCategoryId(c.getId())));
    }

    @Transactional(readOnly = true)
    public CategoryResponse get(Long id) {
        return CatalogMapper.toCategory(find(id), productRepository.countByCategoryId(id));
    }

    @Transactional
    public CategoryResponse create(CategoryRequest req) {
        Category c = new Category();
        apply(c, req, 0L);
        return CatalogMapper.toCategory(categoryRepository.save(c), 0L);
    }

    @Transactional
    public CategoryResponse update(Long id, CategoryRequest req) {
        Category c = find(id);
        apply(c, req, id);
        return CatalogMapper.toCategory(c, productRepository.countByCategoryId(id));
    }

    @Transactional
    public CategoryResponse setActive(Long id, boolean active) {
        Category c = find(id);
        c.setActive(active);
        return CatalogMapper.toCategory(c, productRepository.countByCategoryId(id));
    }

    @Transactional
    public void delete(Long id) {
        Category c = find(id);
        if (productRepository.countByCategoryId(id) > 0) {
            throw new ConflictException("Danh mục đang có sản phẩm, hãy chuyển sang trạng thái ngừng hoạt động thay vì xóa");
        }
        categoryRepository.delete(c);
    }

    private void apply(Category c, CategoryRequest req, Long id) {
        String name = req.name().trim();
        String slug = StringUtil.blankToNull(req.slug()) != null ? req.slug().trim() : SlugUtil.toSlug(name);
        if (categoryRepository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw new ConflictException("Tên danh mục đã tồn tại");
        }
        if (categoryRepository.existsBySlugAndIdNot(slug, id)) {
            throw new ConflictException("Slug danh mục đã tồn tại");
        }
        c.setName(name);
        c.setSlug(slug);
        c.setDescription(StringUtil.blankToNull(req.description()));
        if (req.active() != null) {
            c.setActive(req.active());
        }
    }

    Category find(Long id) {
        return categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy danh mục"));
    }
}
