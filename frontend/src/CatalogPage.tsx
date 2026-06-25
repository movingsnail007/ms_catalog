import React, { useEffect, useState } from "react";
import axios from "axios";
import { useAuth } from "react-oidc-context";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

interface Catalog {
    id: number;
    name: string;
    description: string | null;
}

export default function CatalogPage() {
    const auth = useAuth();
    const [catalogs, setCatalogs] = useState<Catalog[]>([]);

    // Create state
    const [newCatalogName, setNewCatalogName] = useState("");
    const [newCatalogDescription, setNewCatalogDescription] = useState("");

    // Edit state
    const [editingCatalogId, setEditingCatalogId] = useState<number | null>(null);
    const [editCatalogName, setEditCatalogName] = useState("");
    const [editCatalogDescription, setEditCatalogDescription] = useState("");

    const fetchCatalogs = async () => {
        try {
            const res = await axios.get(`${API_URL}/catalogs`);
            setCatalogs(res.data);
        } catch (e) {
            console.error("Error fetching catalogs", e);
        }
    };

    useEffect(() => {
        fetchCatalogs();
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
                { name: newCatalogName, description: newCatalogDescription },
                getAuthConfig(),
            );
            setNewCatalogName("");
            setNewCatalogDescription("");
            fetchCatalogs();
        } catch (e) {
            console.error(e);
            alert("Failed to create catalog. Check if you have 'catalog-admin' role.");
        }
    };

    const handleUpdateCatalog = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!auth.isAuthenticated || editingCatalogId === null) return;
        try {
            await axios.put(
                `${API_URL}/catalogs/${editingCatalogId}`,
                { name: editCatalogName, description: editCatalogDescription },
                getAuthConfig(),
            );
            setEditingCatalogId(null);
            setEditCatalogName("");
            setEditCatalogDescription("");
            fetchCatalogs();
        } catch (e) {
            console.error(e);
            alert("Failed to update catalog. Admins only.");
        }
    };

    const handleDeleteCatalog = async (id: number) => {
        if (!auth.isAuthenticated) return;
        try {
            await axios.delete(`${API_URL}/catalogs/${id}`, getAuthConfig());
            fetchCatalogs();
        } catch (e) {
            console.error(e);
            alert("Failed to delete catalog. Admins only.");
        }
    };

    const startEditing = (catalog: Catalog) => {
        setEditingCatalogId(catalog.id);
        setEditCatalogName(catalog.name);
        setEditCatalogDescription(catalog.description || "");
    };

    const cancelEditing = () => {
        setEditingCatalogId(null);
        setEditCatalogName("");
        setEditCatalogDescription("");
    };

    return (
        <div className="p-4 space-y-8">
            <h2 className="text-2xl font-bold mb-4">Catalog Management</h2>

            {/* Create form */}
            {auth.isAuthenticated && (
                <div className="bg-gray-100 p-4 rounded-lg shadow space-y-4 mb-8">
                    <h3 className="text-xl font-semibold">Create New Catalog</h3>
                    <form onSubmit={handleCreateCatalog} className="flex gap-2 flex-col max-w-md">
                        <input
                            type="text"
                            placeholder="Catalog Name"
                            className="border p-2 rounded"
                            value={newCatalogName}
                            onChange={(e) => setNewCatalogName(e.target.value)}
                            required
                        />
                        <textarea
                            placeholder="Description (optional)"
                            className="border p-2 rounded"
                            value={newCatalogDescription}
                            onChange={(e) => setNewCatalogDescription(e.target.value)}
                        />
                        <button
                            type="submit"
                            className="bg-blue-600 text-white px-4 py-2 rounded self-start"
                        >
                            Create Catalog
                        </button>
                    </form>
                </div>
            )}

            {/* List */}
            <div className="grid grid-cols-1 gap-4">
                {catalogs.length === 0 && <p>No catalogs found.</p>}
                {catalogs.map((catalog) => (
                    <div key={catalog.id} className="border p-4 rounded shadow bg-white">
                        {editingCatalogId === catalog.id ? (
                            <form onSubmit={handleUpdateCatalog} className="flex gap-2 flex-col max-w-md">
                                <h4 className="font-semibold mb-2">Edit Catalog #{catalog.id}</h4>
                                <input
                                    type="text"
                                    className="border p-2 rounded"
                                    value={editCatalogName}
                                    onChange={(e) => setEditCatalogName(e.target.value)}
                                    required
                                />
                                <textarea
                                    className="border p-2 rounded"
                                    value={editCatalogDescription}
                                    onChange={(e) => setEditCatalogDescription(e.target.value)}
                                />
                                <div className="flex gap-2">
                                    <button type="submit" className="bg-green-600 text-white px-3 py-1 rounded text-sm">Save</button>
                                    <button type="button" onClick={cancelEditing} className="bg-gray-400 text-white px-3 py-1 rounded text-sm">Cancel</button>
                                </div>
                            </form>
                        ) : (
                            <div>
                                <h3 className="text-xl font-semibold">{catalog.name} <span className="text-gray-500 text-sm font-normal">(ID: {catalog.id})</span></h3>
                                <p className="text-gray-700 mt-2">{catalog.description || "No description provided."}</p>

                                {auth.isAuthenticated && (
                                    <div className="mt-4 flex gap-2">
                                        <button
                                            onClick={() => startEditing(catalog)}
                                            className="bg-yellow-500 text-white px-3 py-1 rounded text-sm"
                                        >
                                            Edit
                                        </button>
                                        <button
                                            onClick={() => handleDeleteCatalog(catalog.id)}
                                            className="bg-red-600 text-white px-3 py-1 rounded text-sm"
                                        >
                                            Delete
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
}
