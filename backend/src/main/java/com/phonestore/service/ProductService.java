package com.phonestore.service;

import com.phonestore.dto.request.ProductRequest;
import com.phonestore.dto.request.SpecificationRequest;
import com.phonestore.dto.response.*;
import com.phonestore.entity.*;
import com.phonestore.exception.BadRequestException;
import com.phonestore.exception.ConflictException;
import com.phonestore.exception.ResourceNotFoundException;
import com.phonestore.mapper.CatalogMapper;
import com.phonestore.repository.OrderItemRepository;
import com.phonestore.repository.ProductRepository;
import com.phonestore.repository.ReviewRepository;
import com.phonestore.util.PageUtil;
import com.phonestore.util.SlugUtil;
import com.phonestore.util.StringUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.*;

@Service
@RequiredArgsConstructor
public class ProductService {

    private final ProductRepository productRepository;
    private final ReviewRepository reviewRepository;
    private final OrderItemRepository orderItemRepository;
    private final BrandService brandService;
    private final CategoryService categoryService;

    /** Bo loc tim kiem san pham (dung chung cho trang khach hang va admin). */
    public record ProductFilter(String keyword, Long brandId, Long categoryId, BigDecimal minPrice,
                                BigDecimal maxPrice, Boolean featured, Boolean onSale, Boolean inStock,
                                Boolean active, String sort) {
    }

    // ===================== KHACH HANG =====================

    @Transactional(readOnly = true)
    public PageResponse<ProductSummaryResponse> searchPublic(ProductFilter f, int page, int size) {
        Specification<Product> spec = Specification.allOf(
                ProductSpecs.fetchRelations(),
                ProductSpecs.publicVisible(),
                ProductSpecs.keyword(StringUtil.blankToNull(f.keyword())),
                ProductSpecs.brand(f.brandId()),
                ProductSpecs.category(f.categoryId()),
                ProductSpecs.minPrice(f.minPrice()),
                ProductSpecs.maxPrice(f.maxPrice()),
                ProductSpecs.featured(f.featured()),
                ProductSpecs.onSale(f.onSale()),
                ProductSpecs.inStock(f.inStock()));
        var pageable = PageUtil.of(page, size, toSort(f.sort()));
        return PageResponse.of(productRepository.findAll(spec, pageable), CatalogMapper::toSummary);
    }

    @Transactional(readOnly = true)
    public ProductDetailResponse getPublicBySlug(String slug) {
        Product p = productRepository.findBySlug(slug)
                .filter(this::isPublicVisible)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm"));
        return toDetail(p);
    }

    @Transactional(readOnly = true)
    public ProductDetailResponse getPublicById(Long id) {
        Product p = productRepository.findWithBrandAndCategoryById(id)
                .filter(this::isPublicVisible)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm"));
        return toDetail(p);
    }

    @Transactional(readOnly = true)
    public List<ProductSummaryResponse> related(Long productId, int limit) {
        Product p = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm"));
        return productRepository.findRelated(p.getCategory().getId(), productId, PageRequest.of(0, Math.min(limit, 12)))
                .stream().map(CatalogMapper::toSummary).toList();
    }

    // ===================== ADMIN =====================

    @Transactional(readOnly = true)
    public PageResponse<ProductSummaryResponse> searchAdmin(ProductFilter f, int page, int size) {
        Specification<Product> spec = Specification.allOf(
                ProductSpecs.fetchRelations(),
                ProductSpecs.keyword(StringUtil.blankToNull(f.keyword())),
                ProductSpecs.brand(f.brandId()),
                ProductSpecs.category(f.categoryId()),
                ProductSpecs.minPrice(f.minPrice()),
                ProductSpecs.maxPrice(f.maxPrice()),
                ProductSpecs.featured(f.featured()),
                ProductSpecs.onSale(f.onSale()),
                ProductSpecs.active(f.active()));
        var pageable = PageUtil.of(page, size, toSort(f.sort()));
        return PageResponse.of(productRepository.findAll(spec, pageable), CatalogMapper::toSummary);
    }

    @Transactional(readOnly = true)
    public ProductDetailResponse getAdmin(Long id) {
        return toDetail(findWithRelations(id));
    }

    @Transactional
    public ProductDetailResponse create(ProductRequest req) {
        Product p = new Product();
        apply(p, req, 0L);
        productRepository.saveAndFlush(p);
        return toDetail(p);
    }

    @Transactional
    public ProductDetailResponse update(Long id, ProductRequest req) {
        Product p = findWithRelations(id);
        apply(p, req, id);
        productRepository.saveAndFlush(p);
        return toDetail(p);
    }

    @Transactional
    public ProductSummaryResponse updateStock(Long id, int stock) {
        Product p = findWithRelations(id);
        p.setStockQuantity(stock);
        return CatalogMapper.toSummary(p);
    }

    @Transactional
    public ProductSummaryResponse setFeatured(Long id, boolean featured) {
        Product p = findWithRelations(id);
        p.setFeatured(featured);
        return CatalogMapper.toSummary(p);
    }

    @Transactional
    public ProductSummaryResponse setActive(Long id, boolean active) {
        Product p = findWithRelations(id);
        p.setActive(active);
        return CatalogMapper.toSummary(p);
    }

    /**
     * Xoa san pham. Neu san pham da xuat hien trong don hang -> khong xoa cung ma chuyen
     * sang "ngung kinh doanh" de giu toan ven lich su don hang.
     * @return thong diep ket qua
     */
    @Transactional
    public String delete(Long id) {
        Product p = findWithRelations(id);
        if (orderItemRepository.existsByProductId(id)) {
            p.setActive(false);
            return "Sản phẩm đã có trong đơn hàng nên được chuyển sang trạng thái ngừng kinh doanh";
        }
        productRepository.delete(p);
        return "Đã xóa sản phẩm";
    }

    // ===================== HELPER =====================

    private void apply(Product p, ProductRequest req, Long id) {
        String name = req.name().trim();
        String slug = StringUtil.blankToNull(req.slug()) != null ? req.slug().trim() : SlugUtil.toSlug(name);
        String sku = req.sku().trim().toUpperCase(Locale.ROOT);
        if (productRepository.existsBySlugAndIdNot(slug, id)) {
            throw new ConflictException("Slug sản phẩm đã tồn tại");
        }
        if (productRepository.existsBySkuIgnoreCaseAndIdNot(sku, id)) {
            throw new ConflictException("Mã SKU đã tồn tại");
        }
        if (req.salePrice() != null && req.salePrice().compareTo(req.price()) > 0) {
            throw new BadRequestException("Giá khuyến mãi không được lớn hơn giá gốc");
        }
        Brand brand = brandService.find(req.brandId());
        Category category = categoryService.find(req.categoryId());

        p.setBrand(brand);
        p.setCategory(category);
        p.setName(name);
        p.setSlug(slug);
        p.setSku(sku);
        p.setShortDescription(StringUtil.blankToNull(req.shortDescription()));
        p.setDescription(StringUtil.blankToNull(req.description()));
        p.setPrice(req.price());
        p.setSalePrice(req.salePrice());
        p.setStockQuantity(req.stockQuantity());
        if (req.featured() != null) p.setFeatured(req.featured());
        if (req.active() != null) p.setActive(req.active());

        // Hinh anh: thay the toan bo danh sach
        List<String> urls = req.imageUrls() == null ? List.of()
                : req.imageUrls().stream().map(String::trim).filter(s -> !s.isEmpty()).distinct().toList();
        p.getImages().clear();
        for (int i = 0; i < urls.size(); i++) {
            ProductImage img = new ProductImage();
            img.setProduct(p);
            img.setImageUrl(urls.get(i));
            img.setSortOrder(i);
            p.getImages().add(img);
        }
        String thumb = StringUtil.blankToNull(req.thumbnailUrl());
        p.setThumbnailUrl(thumb != null ? thumb : (urls.isEmpty() ? null : urls.get(0)));

        // Thong so ky thuat: thay the toan bo, khong cho trung ten
        List<SpecificationRequest> specs = req.specifications() == null ? List.of() : req.specifications();
        Set<String> names = new HashSet<>();
        for (SpecificationRequest s : specs) {
            if (!names.add(s.name().trim().toLowerCase(Locale.ROOT))) {
                throw new BadRequestException("Thông số \"" + s.name().trim() + "\" bị trùng");
            }
        }
        // Xoa truoc roi flush de tranh vi pham UNIQUE(product_id, spec_name) khi chen lai
        if (!p.getSpecifications().isEmpty()) {
            p.getSpecifications().clear();
            if (p.getId() != null) productRepository.flush();
        }
        for (int i = 0; i < specs.size(); i++) {
            ProductSpecification ps = new ProductSpecification();
            ps.setProduct(p);
            ps.setSpecName(specs.get(i).name().trim());
            ps.setSpecValue(specs.get(i).value().trim());
            ps.setSortOrder(i + 1);
            p.getSpecifications().add(ps);
        }
    }

    private ProductDetailResponse toDetail(Product p) {
        Object[] summary = reviewRepository.ratingSummary(p.getId()).get(0);
        double avg = summary[0] == null ? 0 : Math.round(((Number) summary[0]).doubleValue() * 10) / 10.0;
        long count = summary[1] == null ? 0 : ((Number) summary[1]).longValue();
        return CatalogMapper.toDetail(p, avg, count);
    }

    private boolean isPublicVisible(Product p) {
        return p.isActive() && p.getBrand().isActive() && p.getCategory().isActive();
    }

    Product findWithRelations(Long id) {
        return productRepository.findWithBrandAndCategoryById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm"));
    }

    private Sort toSort(String sort) {
        if (sort == null) return Sort.by(Sort.Direction.DESC, "createdAt").and(Sort.by(Sort.Direction.DESC, "id"));
        return switch (sort) {
            case "price_asc" -> Sort.by(Sort.Direction.ASC, "finalPrice");
            case "price_desc" -> Sort.by(Sort.Direction.DESC, "finalPrice");
            case "name_asc" -> Sort.by(Sort.Direction.ASC, "name");
            case "stock_asc" -> Sort.by(Sort.Direction.ASC, "stockQuantity");
            case "oldest" -> Sort.by(Sort.Direction.ASC, "createdAt");
            case "featured" -> Sort.by(Sort.Direction.DESC, "featured").and(Sort.by(Sort.Direction.DESC, "createdAt"));
            default -> Sort.by(Sort.Direction.DESC, "createdAt").and(Sort.by(Sort.Direction.DESC, "id"));
        };
    }
}
