"use client";

import { useEffect, useState } from "react";
import { Loader2, Search, ShieldCheck, Ban, UserCheck } from "lucide-react";
import { cn } from "@/lib/utils";

export default function AdminUsersPage() {
    const [users, setUsers] = useState<any[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [search, setSearch] = useState("");
    const [isLoading, setIsLoading] = useState(true);

    const fetchUsers = async (p: number, q: string) => {
        setIsLoading(true);
        try {
            const res = await fetch(`/api/admin/users?page=${p}&search=${encodeURIComponent(q)}`);
            const data = await res.json();
            setUsers(data.users || []);
            setTotal(data.total || 0);
            setTotalPages(data.totalPages || 1);
        } catch { } finally { setIsLoading(false); }
    };

    useEffect(() => { fetchUsers(page, search); }, [page]);

    const handleSearch = () => { setPage(1); fetchUsers(1, search); };

    const handleBanToggle = async (userId: string, isBanned: boolean) => {
        await fetch("/api/admin/users", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ userId, action: isBanned ? "unban" : "ban" }),
        });
        setUsers((prev) => prev.map((u) => u.id === userId ? { ...u, deletedAt: isBanned ? null : new Date().toISOString() } : u));
    };

    return (
        <div className="p-6 lg:p-8">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h1 className="text-2xl font-bold">Users</h1>
                    <p className="text-sm text-muted-foreground">{total} total</p>
                </div>
            </div>

            <div className="flex gap-2 mb-6">
                <div className="relative flex-1 max-w-sm">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                        placeholder="Search email, phone, name..."
                        className="w-full h-9 pl-9 pr-3 rounded-lg border bg-background text-sm"
                    />
                </div>
                <button onClick={handleSearch} className="px-4 h-9 bg-primary text-white text-sm font-medium rounded-lg">Search</button>
            </div>

            {isLoading ? (
                <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
            ) : (
                <div className="rounded-2xl border bg-card overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="text-left text-xs text-muted-foreground border-b bg-muted/30">
                                    <th className="px-4 py-3">User</th>
                                    <th className="px-4 py-3">Role</th>
                                    <th className="px-4 py-3">Stats</th>
                                    <th className="px-4 py-3">Joined</th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="px-4 py-3">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {users.map((u) => (
                                    <tr key={u.id} className="border-b last:border-0 hover:bg-accent/30">
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-2">
                                                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold">
                                                    {(u.profile?.displayName || u.email)?.[0]?.toUpperCase()}
                                                </div>
                                                <div>
                                                    <p className="font-medium text-xs">{u.profile?.displayName || u.email?.split("@")[0]}</p>
                                                    <p className="text-[10px] text-muted-foreground">{u.email}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className={cn("text-[10px] px-2 py-0.5 rounded-full font-semibold",
                                                u.role === "ADMIN" ? "bg-purple-100 text-purple-700" : "bg-muted"
                                            )}>{u.role}</span>
                                        </td>
                                        <td className="px-4 py-3 text-xs text-muted-foreground">
                                            {u._count.listings}L · {u._count.ordersAsBuyer}B · {u._count.ordersAsSeller}S
                                        </td>
                                        <td className="px-4 py-3 text-xs text-muted-foreground">
                                            {new Date(u.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "2-digit" })}
                                        </td>
                                        <td className="px-4 py-3">
                                            {u.deletedAt ? (
                                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-100 text-red-700 font-semibold">Banned</span>
                                            ) : u.phoneVerified ? (
                                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-semibold flex items-center gap-0.5 w-fit"><ShieldCheck className="w-3 h-3" />Verified</span>
                                            ) : (
                                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-muted font-semibold">Active</span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3">
                                            {u.role !== "ADMIN" && (
                                                <button
                                                    onClick={() => handleBanToggle(u.id, !!u.deletedAt)}
                                                    className={cn("text-[11px] px-2.5 py-1 rounded-lg font-medium flex items-center gap-1",
                                                        u.deletedAt ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100" : "bg-red-50 text-red-600 hover:bg-red-100"
                                                    )}
                                                >
                                                    {u.deletedAt ? <><UserCheck className="w-3 h-3" /> Unban</> : <><Ban className="w-3 h-3" /> Ban</>}
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {totalPages > 1 && (
                        <div className="flex items-center justify-between px-4 py-3 border-t text-sm">
                            <span className="text-muted-foreground">Page {page} of {totalPages}</span>
                            <div className="flex gap-1">
                                <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="px-3 py-1 border rounded text-xs disabled:opacity-30">Prev</button>
                                <button disabled={page >= totalPages} onClick={() => setPage(page + 1)} className="px-3 py-1 border rounded text-xs disabled:opacity-30">Next</button>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
