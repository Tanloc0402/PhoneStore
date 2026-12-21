package com.phonestore.service;

import com.phonestore.dto.request.BrandRequest;
import com.phonestore.dto.response.BrandResponse;
import com.phonestore.dto.response.PageResponse;
import com.phonestore.entity.Brand;
import com.phonestore.exception.ConflictException;
import com.phonestore.exception.ResourceNotFoundException;
import com.phonestore.mapper.CatalogMapper;
import com.phonestore.repository.BrandRepository;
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
public class BrandService {

    private final BrandRepository brandRepository;
    private final ProductRepository productRepository;

    @Transactional(readOnly = true)
    public List<BrandResponse> listActive() {
        return brandRepository.findByActiveTrueOrderByNameAsc().stream()
                .map(b -> CatalogMapper.toBrand(b, null)).toList();
    }

    @Transactional(readOnly = true)
    public PageResponse<BrandResponse> search(String keyword, Boolean active, int page, int size) {
        var pageable = PageUtil.of(page, size, Sort.by("name"));
        return PageResponse.of(brandRepository.search(StringUtil.blankToNull(keyword), active, pageable),
                b -> CatalogMapper.toBrand(b, productRepository.countByBrandId(b.getId())));
    }

    @Transactional(readOnly = true)
    public BrandResponse get(Long id) {
        Brand b = find(id);
        return CatalogMapper.toBrand(b, productRepository.countByBrandId(id));
    }

    @Transactional
    public BrandResponse create(BrandRequest req) {
        Brand b = new Brand();
        apply(b, req, 0L);
        return CatalogMapper.toBrand(brandRepository.save(b), 0L);
    }

    @Transactional
    public BrandResponse update(Long id, BrandRequest req) {
        Brand b = find(id);
        apply(b, req, id);
        return CatalogMapper.toBrand(b, productRepository.countByBrandId(id));
    }

    @Transactional
    public BrandResponse setActive(Long id, boolean active) {
        Brand b = find(id);
        b.setActive(active);
        return CatalogMapper.toBrand(b, productRepository.countByBrandId(id));
    }

    /** Chi xoa khi chua co san pham; neu da co san pham thi yeu cau ngung hoat dong thay vi xoa. */
    @Transactional
    public void delete(Long id) {
        Brand b = find(id);
        if (productRepository.countByBrandId(id) > 0) {
            throw new ConflictException("Thương hiệu đang có sản phẩm, hãy chuyển sang trạng thái ngừng hoạt động thay vì xóa");
        }
        brandRepository.delete(b);
    }

    private void apply(Brand b, BrandRequest req, Long id) {
        String name = req.name().trim();
        String slug = StringUtil.blankToNull(req.slug()) != null ? req.slug().trim() : SlugUtil.toSlug(name);
        if (brandRepository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw new ConflictException("Tên thương hiệu đã tồn tại");
        }
        if (brandRepository.existsBySlugAndIdNot(slug, id)) {
            throw new ConflictException("Slug thương hiệu đã tồn tại");
        }
        b.setName(name);
        b.setSlug(slug);
        b.setLogoUrl(StringUtil.blankToNull(req.logoUrl()));
        b.setDescription(StringUtil.blankToNull(req.description()));
        if (req.active() != null) {
            b.setActive(req.active());
        }
    }

    Brand find(Long id) {
        return brandRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy thương hiệu"));
    }
}
