"use client";

import { useState } from "react";
import Header from "@/components/header";
import { ProductCard, type ProductCardProps } from "@/components/product-card";

// Mock data - will be fetched from API in production
const mockProducts: ProductCardProps[] = [
  {
    id: "1",
    name: "Premium Wireless Headphones",
    description: "High-quality wireless headphones with noise cancellation",
    price: 299.99,
    images: ["/placeholder-product.jpg"],
    vendorName: "TechStore",
    stock: 50,
  },
  {
    id: "2",
    name: "Organic Cotton T-Shirt",
    description: "Sustainable and comfortable organic cotton t-shirt",
    price: 49.99,
    images: ["/placeholder-tshirt.jpg"],
    vendorName: "EcoWear",
    stock: 100,
  },
  {
    id: "3",
    name: "Smart Watch Pro",
    description: "Advanced smartwatch with health tracking features",
    price: 399.99,
    images: ["/placeholder-watch.jpg"],
    vendorName: "TechStore",
    stock: 25,
  },
  {
    id: "4",
    name: "Artisan Coffee Beans",
    description: "Single-origin coffee beans from Ethiopia",
    price: 24.99,
    images: ["/placeholder-coffee.jpg"],
    vendorName: "CoffeeCo",
    stock: 0,
  },
];

export default function HomePage() {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredProducts = mockProducts.filter((product) =>
    product.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      
      <main className="flex-1">
        {/* Hero Section */}
        <section className="bg-gradient-to-r from-primary to-primary/80 text-primary-foreground py-16">
          <div className="container mx-auto px-4 text-center">
            <h1 className="text-4xl md:text-5xl font-bold mb-4">
              Welcome to Aura Commerce
            </h1>
            <p className="text-xl mb-8 opacity-90">
              Discover unique products from verified vendors worldwide
            </p>
            <div className="max-w-md mx-auto flex gap-2">
              <input
                type="text"
                placeholder="Search for products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1 px-4 py-3 rounded-md text-foreground"
              />
              <button className="px-6 py-3 bg-background text-foreground rounded-md font-semibold hover:bg-background/90 transition-colors">
                Search
              </button>
            </div>
          </div>
        </section>

        {/* Featured Products */}
        <section className="container mx-auto px-4 py-12">
          <h2 className="text-2xl font-bold mb-6">Featured Products</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} {...product} />
            ))}
          </div>
          {filteredProducts.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              No products found matching your search.
            </div>
          )}
        </section>

        {/* Features Section */}
        <section className="bg-muted py-12">
          <div className="container mx-auto px-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="text-center">
                <div className="w-12 h-12 bg-primary text-primary-foreground rounded-full flex items-center justify-center mx-auto mb-4">
                  ✓
                </div>
                <h3 className="font-semibold mb-2">Verified Vendors</h3>
                <p className="text-muted-foreground">
                  All vendors are verified for quality and authenticity
                </p>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 bg-primary text-primary-foreground rounded-full flex items-center justify-center mx-auto mb-4">
                  🚚
                </div>
                <h3 className="font-semibold mb-2">Fast Shipping</h3>
                <p className="text-muted-foreground">
                  Quick delivery from warehouses near you
                </p>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 bg-primary text-primary-foreground rounded-full flex items-center justify-center mx-auto mb-4">
                  🔒
                </div>
                <h3 className="font-semibold mb-2">Secure Payments</h3>
                <p className="text-muted-foreground">
                  Protected transactions with Stripe Connect
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t py-8">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <h4 className="font-semibold mb-4">Shop</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="/products" className="hover:text-foreground">All Products</a></li>
                <li><a href="/categories" className="hover:text-foreground">Categories</a></li>
                <li><a href="/vendors" className="hover:text-foreground">Vendors</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Support</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="/help" className="hover:text-foreground">Help Center</a></li>
                <li><a href="/shipping" className="hover:text-foreground">Shipping Info</a></li>
                <li><a href="/returns" className="hover:text-foreground">Returns</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Company</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="/about" className="hover:text-foreground">About Us</a></li>
                <li><a href="/careers" className="hover:text-foreground">Careers</a></li>
                <li><a href="/press" className="hover:text-foreground">Press</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Legal</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="/privacy" className="hover:text-foreground">Privacy Policy</a></li>
                <li><a href="/terms" className="hover:text-foreground">Terms of Service</a></li>
              </ul>
            </div>
          </div>
          <div className="mt-8 pt-8 border-t text-center text-sm text-muted-foreground">
            © 2024 Aura Commerce. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
