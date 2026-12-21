import { lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import ScrollToTop from './components/common/ScrollToTop';
import CustomerLayout from './layouts/CustomerLayout';
import AdminLayout from './layouts/AdminLayout';
import AccountLayout from './components/customer/AccountLayout';
import ProtectedRoute from './routes/ProtectedRoute';
import AdminRoute from './routes/AdminRoute';
import GuestRoute from './routes/GuestRoute';

import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';

import HomePage from './pages/customer/HomePage';
import ProductListPage from './pages/customer/ProductListPage';
import ProductDetailPage from './pages/customer/ProductDetailPage';
import CartPage from './pages/customer/CartPage';
import CheckoutPage from './pages/customer/CheckoutPage';
import OrderSuccessPage from './pages/customer/OrderSuccessPage';
import OrderHistoryPage from './pages/customer/OrderHistoryPage';
import OrderDetailPage from './pages/customer/OrderDetailPage';
import ProfilePage from './pages/customer/ProfilePage';
import AddressPage from './pages/customer/AddressPage';
import NotFoundPage from './pages/customer/NotFoundPage';
import ForbiddenPage from './pages/customer/ForbiddenPage';

// Trang quan tri tai theo yeu cau (code splitting): khach hang khong phai tai ma admin + Chart.js.
const DashboardPage = lazy(() => import('./pages/admin/DashboardPage'));
const AdminProductListPage = lazy(() => import('./pages/admin/ProductListPage'));
const ProductFormPage = lazy(() => import('./pages/admin/ProductFormPage'));
const CategoryPage = lazy(() => import('./pages/admin/CategoryPage'));
const BrandPage = lazy(() => import('./pages/admin/BrandPage'));
const OrderListPage = lazy(() => import('./pages/admin/OrderListPage'));
const AdminOrderDetailPage = lazy(() => import('./pages/admin/OrderDetailPage'));
const UserListPage = lazy(() => import('./pages/admin/UserListPage'));
const UserDetailPage = lazy(() => import('./pages/admin/UserDetailPage'));
const CouponPage = lazy(() => import('./pages/admin/CouponPage'));
const ReviewPage = lazy(() => import('./pages/admin/ReviewPage'));
const StatisticsPage = lazy(() => import('./pages/admin/StatisticsPage'));

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<GuestRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        <Route element={<CustomerLayout />}>
          <Route index element={<HomePage />} />
          <Route path="products" element={<ProductListPage />} />
          <Route path="products/:slug" element={<ProductDetailPage />} />
          <Route path="forbidden" element={<ForbiddenPage />} />

          {/* Chi khach hang da dang nhap */}
          <Route element={<ProtectedRoute />}>
            <Route path="cart" element={<CartPage />} />
            <Route path="checkout" element={<CheckoutPage />} />
            <Route path="order-success/:id" element={<OrderSuccessPage />} />
            <Route path="account" element={<AccountLayout />}>
              <Route index element={<ProfilePage />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="orders" element={<OrderHistoryPage />} />
              <Route path="orders/:id" element={<OrderDetailPage />} />
              <Route path="addresses" element={<AddressPage />} />
            </Route>
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Route>

        {/* Khu vuc quan tri - chi ADMIN */}
        <Route path="/admin" element={<AdminRoute />}>
          <Route element={<AdminLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="products" element={<AdminProductListPage />} />
            <Route path="products/new" element={<ProductFormPage />} />
            <Route path="products/:id/edit" element={<ProductFormPage />} />
            <Route path="categories" element={<CategoryPage />} />
            <Route path="brands" element={<BrandPage />} />
            <Route path="orders" element={<OrderListPage />} />
            <Route path="orders/:id" element={<AdminOrderDetailPage />} />
            <Route path="users" element={<UserListPage />} />
            <Route path="users/:id" element={<UserDetailPage />} />
            <Route path="coupons" element={<CouponPage />} />
            <Route path="reviews" element={<ReviewPage />} />
            <Route path="statistics" element={<StatisticsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Route>
      </Routes>
    </>
  );
}
