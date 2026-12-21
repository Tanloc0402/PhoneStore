package com.phonestore.service;

import com.phonestore.config.AppProperties;
import com.phonestore.dto.response.DashboardResponse;
import com.phonestore.dto.response.DashboardResponse.BestSeller;
import com.phonestore.dto.response.DashboardResponse.BrandRevenue;
import com.phonestore.dto.response.DashboardResponse.MonthlyRevenue;
import com.phonestore.entity.enums.OrderStatus;
import com.phonestore.entity.enums.RoleName;
import com.phonestore.mapper.CatalogMapper;
import com.phonestore.mapper.OrderMapper;
import com.phonestore.repository.OrderItemRepository;
import com.phonestore.repository.OrderRepository;
import com.phonestore.repository.ProductRepository;
import com.phonestore.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Year;
import java.util.*;

/** Thong ke cho trang quan tri. Doanh thu chi tinh don COMPLETED va da thanh toan (PAID). */
@Service
@RequiredArgsConstructor
public class DashboardService {

    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final AppProperties props;

    @Transactional(readOnly = true)
    public DashboardResponse getDashboard(Integer yearParam) {
        int year = yearParam != null ? yearParam : Year.now().getValue();

        Map<String, Long> statusCounts = new LinkedHashMap<>();
        for (OrderStatus s : OrderStatus.values()) statusCounts.put(s.name(), 0L);
        long totalOrders = 0;
        for (Object[] row : orderRepository.countGroupByStatus()) {
            long c = ((Number) row[1]).longValue();
            statusCounts.put(((OrderStatus) row[0]).name(), c);
            totalOrders += c;
        }

        // Doanh thu 12 thang (thang khong co don = 0)
        Map<Integer, MonthlyRevenue> byMonth = new TreeMap<>();
        for (int m = 1; m <= 12; m++) byMonth.put(m, new MonthlyRevenue(m, BigDecimal.ZERO, 0));
        for (Object[] row : orderRepository.revenueByMonth(year)) {
            int m = ((Number) row[0]).intValue();
            byMonth.put(m, new MonthlyRevenue(m, toBigDecimal(row[1]), ((Number) row[2]).longValue()));
        }

        List<BestSeller> bestSellers = orderItemRepository.findBestSellers(PageRequest.of(0, 5)).stream()
                .map(r -> new BestSeller((Long) r[0], (String) r[1], (String) r[2],
                        ((Number) r[3]).longValue(), toBigDecimal(r[4])))
                .toList();

        List<BrandRevenue> byBrand = orderRepository.revenueByBrand(year).stream()
                .map(r -> new BrandRevenue((String) r[0], toBigDecimal(r[1]), ((Number) r[2]).longValue()))
                .toList();

        List<Integer> years = new ArrayList<>(orderRepository.findOrderYears());
        if (!years.contains(Year.now().getValue())) years.add(0, Year.now().getValue());
        if (!years.contains(year)) years.add(year);
        years.sort(Comparator.reverseOrder());

        return new DashboardResponse(
                productRepository.count(),
                productRepository.countByActiveTrue(),
                userRepository.countByRole_Name(RoleName.CUSTOMER),
                totalOrders,
                statusCounts.get("PENDING"),
                statusCounts.get("CONFIRMED"),
                statusCounts.get("SHIPPING"),
                statusCounts.get("COMPLETED"),
                statusCounts.get("CANCELLED"),
                orderRepository.sumRevenue(),
                year,
                years,
                new ArrayList<>(byMonth.values()),
                statusCounts,
                bestSellers,
                productRepository.findLowStock(props.stock().lowThreshold(), PageRequest.of(0, 10)).stream()
                        .map(CatalogMapper::toSummary).toList(),
                orderRepository.findRecent(PageRequest.of(0, 6)).stream()
                        .map(o -> OrderMapper.toListItem(o, false)).toList(),
                byBrand);
    }

    private static BigDecimal toBigDecimal(Object o) {
        if (o == null) return BigDecimal.ZERO;
        if (o instanceof BigDecimal b) return b;
        return new BigDecimal(o.toString());
    }
}
