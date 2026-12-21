package com.phonestore.dto.response;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public record DashboardResponse(
        long totalProducts,
        long activeProducts,
        long totalCustomers,
        long totalOrders,
        long pendingOrders,
        long confirmedOrders,
        long shippingOrders,
        long completedOrders,
        long cancelledOrders,
        BigDecimal totalRevenue,
        int year,
        List<Integer> availableYears,
        List<MonthlyRevenue> monthlyRevenue,
        Map<String, Long> orderStatusCounts,
        List<BestSeller> bestSellers,
        List<ProductSummaryResponse> lowStockProducts,
        List<OrderResponse> recentOrders,
        List<BrandRevenue> revenueByBrand
) {
    public record MonthlyRevenue(int month, BigDecimal revenue, long orderCount) {
    }

    public record BestSeller(Long productId, String productName, String thumbnailUrl, long quantitySold, BigDecimal revenue) {
    }

    public record BrandRevenue(String brandName, BigDecimal revenue, long quantity) {
    }
}
