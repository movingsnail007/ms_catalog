import React, { useEffect, useState } from "react";
import axios from "axios";
import { useAuth } from "react-oidc-context";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

interface Catalog {
    id: number;
    name: string;
    description: string;
}

interface Product {
    id: number;
    name: string;
    description: string;
    price: number;
    catalog_id: number;
    category_id: number;
}

interface Category {
    id: number;
    name: string;
    description: string;
}

export default function CatalogManager() {
    const auth = useAuth();

    const [catalogs, setCatalogs] = useState<Catalog[]>([]);
    const [products, setProducts] = useState<Product[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);

    // State for forms
    const [newCatalogName, setNewCatalogName] = useState("");
    const [newProductName, setNewProductName] = useState("");
    const [newProductPrice, setNewProductPrice] = useState(0);
    const [newCategoryName, setNewCategoryName] = useState("");

    const fetchPublicData = async () => {
        try {
            const catRes = await axios.get(`${API_URL}/catalogs`);
            setCatalogs(catRes.data);
            const prodRes = await axios.get(`${API_URL}/products`);
            setProducts(prodRes.data);
            const categRes = await axios.get(`${API_URL}/categories`);
            setCategories(categRes.data);
        } catch (e) {
            console.error("Error fetching data", e);
        }
    };

    useEffect(() => {
        fetchPublicData();
    }, []);

    const getAuthConfig = () => {
        if (!auth.user?.access_token) return {};
        return {
            headers: {
                Authorization: `Bearer ${auth.user.access_token}`,
            },
        };
    };

    const handleCreateCatalog = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!auth.isAuthenticated) return;
        try {
            await axios.post(
                `${API_URL}/catalogs`,
                { name: newCatalogName, description: "" },
                getAuthConfig(),
            );
            setNewCatalogName("");
            fetchPublicData();
        } catch (e) {
            console.error(e);
            alert(
                "Failed to create catalog. Check if you have 'catalog-admin' role.",
            );
        }
    };

    const handleCreateCategory = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!auth.isAuthenticated) return;
        try {
            await axios.post(
                `${API_URL}/categories`,
                { name: newCategoryName, description: "" },
                getAuthConfig(),
            );
            setNewCategoryName("");
            fetchPublicData();
        } catch (e) {
            console.error(e);
            alert(
                "Failed to create category. Check if you have 'catalog-admin' role.",
            );
        }
    };

    const handleCreateProduct = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!auth.isAuthenticated) return;
        if (catalogs.length === 0 || categories.length === 0) {
            alert(
                "Need at least one catalog and category to create a product.",
            );
            return;
        }
        try {
            await axios.post(
                `${API_URL}/products`,
                {
                    name: newProductName,
                    description: "",
                    price: newProductPrice,
                    catalog_id: catalogs[0].id,
                    category_id: categories[0].id,
                },
                getAuthConfig(),
            );
            setNewProductName("");
            setNewProductPrice(0);
            fetchPublicData();
        } catch (e) {
            console.error(e);
            alert(
                "Failed to create product. Check if you have 'catalog-admin' role.",
            );
        }
    };

    const handleDeleteProduct = async (id: number) => {
        if (!auth.isAuthenticated) return;
        try {
            await axios.delete(`${API_URL}/products/${id}`, getAuthConfig());
            fetchPublicData();
        } catch (e) {
            console.error(e);
            alert("Failed to delete. Admins only.");
        }
    };

    return (
        <div className="p-4 space-y-8">
            <div>
                <h2 className="text-2xl font-bold mb-4">Public Catalog View</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Catalogs */}
                    <div className="border p-4 rounded shadow">
                        <h3 className="text-xl font-semibold mb-2">Catalogs</h3>
                        <ul>
                            {catalogs.map((c) => (
                                <li key={`cat-${c.id}`}>
                                    {c.name} (ID: {c.id})
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Categories */}
                    <div className="border p-4 rounded shadow">
                        <h3 className="text-xl font-semibold mb-2">
                            Categories
                        </h3>
                        <ul>
                            {categories.map((c) => (
                                <li key={`categ-${c.id}`}>
                                    {c.name} (ID: {c.id})
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Products */}
                    <div className="border p-4 rounded shadow">
                        <h3 className="text-xl font-semibold mb-2">Products</h3>
                        <ul>
                            {products.map((p) => (
                                <li key={`prod-${p.id}`} className="mb-2">
                                    {p.name} - ${p.price} (Cat: {p.catalog_id},
                                    Categ: {p.category_id})
                                    {auth.isAuthenticated && (
                                        <button
                                            onClick={() =>
                                                handleDeleteProduct(p.id)
                                            }
                                            className="ml-2 text-red-500 text-sm"
                                        >
                                            Delete
                                        </button>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </div>

            {auth.isAuthenticated && (
                <div className="bg-gray-100 p-4 rounded-lg shadow space-y-6">
                    <h2 className="text-2xl font-bold text-gray-800">
                        Admin Actions
                    </h2>
                    <p className="text-sm text-gray-600">
                        You are authenticated. You can try creating entries
                        (requires `catalog-admin` role in Keycloak).
                    </p>

                    <form onSubmit={handleCreateCatalog} className="flex gap-2">
                        <input
                            type="text"
                            placeholder="Catalog Name"
                            className="border p-2 rounded flex-grow"
                            value={newCatalogName}
                            onChange={(e) => setNewCatalogName(e.target.value)}
                            required
                        />
                        <button
                            type="submit"
                            className="bg-blue-600 text-white px-4 py-2 rounded"
                        >
                            Create Catalog
                        </button>
                    </form>

                    <form
                        onSubmit={handleCreateCategory}
                        className="flex gap-2"
                    >
                        <input
                            type="text"
                            placeholder="Category Name"
                            className="border p-2 rounded flex-grow"
                            value={newCategoryName}
                            onChange={(e) => setNewCategoryName(e.target.value)}
                            required
                        />
                        <button
                            type="submit"
                            className="bg-blue-600 text-white px-4 py-2 rounded"
                        >
                            Create Category
                        </button>
                    </form>

                    <form
                        onSubmit={handleCreateProduct}
                        className="flex gap-2 items-center"
                    >
                        <input
                            type="text"
                            placeholder="Product Name"
                            className="border p-2 rounded flex-grow"
                            value={newProductName}
                            onChange={(e) => setNewProductName(e.target.value)}
                            required
                        />
                        <input
                            type="number"
                            placeholder="Price"
                            className="border p-2 rounded w-24"
                            value={newProductPrice}
                            onChange={(e) =>
                                setNewProductPrice(Number(e.target.value))
                            }
                            required
                        />
                        <button
                            type="submit"
                            className="bg-blue-600 text-white px-4 py-2 rounded"
                        >
                            Create Product
                        </button>
                    </form>
                    <p className="text-xs text-gray-500">
                        Note: Creating a product uses the first available
                        catalog and category IDs for simplicity.
                    </p>
                </div>
            )}
        </div>
    );
}
