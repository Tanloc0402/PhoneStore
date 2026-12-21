import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import Header from '../components/customer/Header';
import Footer from '../components/customer/Footer';
import brandService from '../services/brandService';
import categoryService from '../services/categoryService';

/** Bo cuc trang khach hang: Header + noi dung + Footer. */
export default function CustomerLayout() {
  const [brands, setBrands] = useState([]);
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    brandService.getActive().then(setBrands).catch(() => setBrands([]));
    categoryService.getActive().then(setCategories).catch(() => setCategories([]));
  }, []);

  return (
    <div className="d-flex flex-column min-vh-100 ps-customer">
      <Header brands={brands} categories={categories} />
      <main className="flex-grow-1">
        <Outlet />
      </main>
      <Footer brands={brands} categories={categories} />
    </div>
  );
}
