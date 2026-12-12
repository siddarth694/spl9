import { useState } from "react";

import { useAuction } from "../context/AuctionContext.jsx";

import {
    roles,
    roleIcons,
    isAssignedPlayer
} from "../utils/storage.js";

import { downloadPlayersPDF } from "../utils/pdfExport.js";

import {
    Users,
    UserPlus,
    ListPlus,
    Search,
    Pencil,
    Trash2,
    Save,
    X,
    Download,
    RotateCcw
} from "lucide-react";

const inputClass =
    "w-full bg-slate-800 border border-slate-700 rounded-lg p-3";

const sectionClass =
    "bg-slate-900 border border-slate-700 rounded-xl p-6";

const statusColors = {
    Available: "bg-blue-500/10 text-blue-400",
    Sold: "bg-green-500/10 text-green-400",
    Unsold: "bg-red-500/10 text-red-400",
    Retained: "bg-purple-500/10 text-purple-400"
};

function CategoryOptions({ value, onChange, name }) {

    return (

        <div className="grid grid-cols-2 gap-3">

            {roles.map(role => (

                <label
                    key={role}
                    className={`cursor-pointer border rounded-xl p-3 flex items-center gap-3 ${
                        value === role
                            ? "border-yellow-400 bg-yellow-400/10"
                            : "border-slate-700 bg-slate-800"
                    }`}
                >

                    <input
                        type="radio"
                        name={name}
                        value={role}
                        checked={value === role}
                        onChange={() => onChange(role)}
                        className="accent-yellow-400"
                        required
                    />

                    <span>{roleIcons[role]}</span>

                    <span className="font-medium">

                        {role}

                    </span>

                </label>

            ))}

        </div>

    );
}

function Players() {

    const {
        data,
        updateData,
        addPlayer,
        editPlayer,
        deletePlayer,
        makeAvailable
    } = useAuction();

    const [name, setName] = useState("");
    const [role, setRole] = useState("");

    const [bulkNames, setBulkNames] = useState("");
    const [bulkRole, setBulkRole] = useState("");

    const [search, setSearch] = useState("");
    const [categoryFilter, setCategoryFilter] = useState("All");
    const [statusFilter, setStatusFilter] = useState("All");

    const [editingId, setEditingId] = useState(null);
    const [editName, setEditName] = useState("");
    const [editRole, setEditRole] = useState("");

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    // PLAYER STATISTICS

    const totalPlayers = data.players.length;

    const availableCount = data.players.filter(
        p => p.status === "Available"
    ).length;

    const soldCount = data.players.filter(
        p => p.status === "Sold"
    ).length;

    const unsoldCount = data.players.filter(
        p => p.status === "Unsold"
    ).length;

    const retainedCount = data.players.filter(
        p => p.status === "Retained"
    ).length;

    const directRetentionCount = data.transactions.filter(
        t => t.type === "Retained" && t.points === 0
    ).length;

    const paidRetentionCount = data.transactions.filter(
        t => t.type === "Retained" && t.points > 0
    ).length;

    const retentionPoints = data.transactions
        .filter(t => t.type === "Retained")
        .reduce((sum, t) => sum + t.points, 0);

    const allCategories = [
        ...new Set([
            ...roles,
            ...data.players.map(p => p.role)
        ])
    ];

    // NOTIFICATIONS

    function showSuccess(text) {

        setMessage(text);
        setError("");
    }

    function showError(text) {

        setError(text);
        setMessage("");
    }

    // INDIVIDUAL REGISTRATION

    function handleAddPlayer(e) {

        e.preventDefault();

        try {

            if (!name.trim()) {
                throw new Error("Enter player name");
            }

            if (!roles.includes(role)) {
                throw new Error("Select player category");
            }

            addPlayer(name, role);

            showSuccess(`${name.trim()} registered successfully`);

            setName("");
            setRole("");

        } catch (err) {

            showError(err.message);
        }
    }

    // BULK REGISTRATION

    function handleBulkAdd(e) {

        e.preventDefault();

        try {

            if (!roles.includes(bulkRole)) {
                throw new Error("Select a category");
            }

            const names = bulkNames
                .split(/[\n,]+/)
                .map(name => name.trim())
                .filter(Boolean);

            if (names.length === 0) {
                throw new Error("Enter at least one player name");
            }

            const newPlayers = names.map(playerName => ({
                id: crypto.randomUUID(),
                name: playerName,
                role: bulkRole,
                status: "Available"
            }));

            updateData({
                ...data,
                players: [
                    ...data.players,
                    ...newPlayers
                ]
            });

            showSuccess(
                `${newPlayers.length} players registered successfully`
            );

            setBulkNames("");
            setBulkRole("");

        } catch (err) {

            showError(err.message);
        }
    }

    // EDIT PLAYER

    function startEdit(player) {

        setEditingId(player.id);
        setEditName(player.name);
        setEditRole(player.role);

        setError("");
        setMessage("");
    }

    function cancelEdit() {

        setEditingId(null);
        setEditName("");
        setEditRole("");
    }

    function handleEditPlayer(e) {

        e.preventDefault();

        try {

            editPlayer(editingId, {
                name: editName,
                role: editRole
            });

            showSuccess("Player updated successfully");

            cancelEdit();

        } catch (err) {

            showError(err.message);
        }
    }

    // DELETE PLAYER

    function handleDelete(player) {

        if (isAssignedPlayer(player)) {

            showError(
                "Undo the sale or retention before deleting this player"
            );

            return;
        }

        if (!window.confirm(
            `Delete ${player.name}?`
        )) return;

        try {

            deletePlayer(player.id);

            if (editingId === player.id) {
                cancelEdit();
            }

            showSuccess(`${player.name} deleted successfully`);

        } catch (err) {

            showError(err.message);
        }
    }

    // INDIVIDUAL RE-AUCTION

    function handleMakeAvailable(player) {

        if (!window.confirm(
            `Make ${player.name} available for auction again?`
        )) return;

        try {

            makeAvailable(player.id);

            showSuccess(
                `${player.name} is available for auction again`
            );

        } catch (err) {

            showError(err.message);
        }
    }

    // PDF EXPORT

    function handleDownloadPDF() {

        try {

            downloadPlayersPDF(data);

            showSuccess("Registered players PDF downloaded");

        } catch (err) {

            showError(err.message);
        }
    }

    // SEARCH AND FILTER

    const filteredPlayers = data.players.filter(player => {

        const transaction = data.transactions.find(
            t => t.playerId === player.id
        );

        const team = data.teams.find(
            t => t.id === transaction?.teamId
        );

        const searchableText = `
            ${player.name}
            ${player.role}
            ${player.status}
            ${team?.name ?? ""}
        `.toLowerCase();

        const matchesSearch = searchableText.includes(
            search.trim().toLowerCase()
        );

        const matchesCategory =
            categoryFilter === "All" ||
            player.role === categoryFilter;

        const matchesStatus =
            statusFilter === "All" ||
            player.status === statusFilter;

        return (
            matchesSearch &&
            matchesCategory &&
            matchesStatus
        );
    });

    return (

        <div className="p-6 max-w-[1600px] mx-auto">

            {/* PAGE HEADER */}

            <div className="flex flex-wrap justify-between items-center gap-4">

                <div>

                    <h1 className="text-3xl font-bold flex items-center gap-3">

                        <Users className="text-yellow-400" />

                        Player Management

                    </h1>

                    <p className="text-slate-400 mt-2">

                        Register and manage SPL Season 9 players

                    </p>

                </div>

                <button
                    onClick={handleDownloadPDF}
                    className="bg-green-600 hover:bg-green-700 px-5 py-3 rounded-xl font-bold flex items-center gap-2"
                >

                    <Download size={20} />

                    Download Players PDF

                </button>

            </div>

            {/* NOTIFICATIONS */}

            {message && (

                <div className="mt-5 p-4 bg-green-500/10 border border-green-500 rounded-xl text-green-400">

                    {message}

                </div>

            )}

            {error && (

                <div className="mt-5 p-4 bg-red-500/10 border border-red-500 rounded-xl text-red-400">

                    {error}

                </div>

            )}

            {/* OVERALL STATISTICS */}

            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mt-6">

                {[
                    ["Total Registered", totalPlayers, "text-white"],
                    ["Available", availableCount, "text-blue-400"],
                    ["Sold", soldCount, "text-green-400"],
                    ["Unsold", unsoldCount, "text-red-400"],
                    ["Retained", retainedCount, "text-purple-400"]
                ].map(([label, count, color]) => (

                    <div
                        key={label}
                        className="bg-slate-900 border border-slate-700 rounded-xl p-5"
                    >

                        <p className="text-slate-400">

                            {label}

                        </p>

                        <h2 className={`text-3xl font-bold mt-2 ${color}`}>

                            {count}

                        </h2>

                    </div>

                ))}

            </div>

            {/* RETENTION STATISTICS */}

            <div className="bg-purple-500/5 border border-purple-500/40 rounded-xl p-6 mt-6">

                <h2 className="text-xl font-bold text-purple-400">

                    🛡️ Retention Overview

                </h2>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-5">

                    {[
                        ["Total Retained", `${retainedCount}/8`],
                        ["Direct Retentions", directRetentionCount],
                        ["Paid Retentions", paidRetentionCount],
                        ["Retention Points Spent", retentionPoints]
                    ].map(([label, value]) => (

                        <div
                            key={label}
                            className="bg-slate-900 rounded-xl p-4"
                        >

                            <p className="text-slate-400 text-sm">

                                {label}

                            </p>

                            <h3 className="text-3xl font-bold text-purple-400 mt-2">

                                {value}

                            </h3>

                        </div>

                    ))}

                </div>

            </div>

            {/* CATEGORY STATISTICS */}

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6">

                {roles.map(category => (

                    <div
                        key={category}
                        className="bg-slate-900 border border-slate-700 rounded-xl p-5"
                    >

                        <div className="flex items-center gap-3">

                            <span className="text-3xl">

                                {roleIcons[category]}

                            </span>

                            <div>

                                <p className="text-slate-400">

                                    {category}

                                </p>

                                <h3 className="text-2xl font-bold">

                                    {
                                        data.players.filter(
                                            p => p.role === category
                                        ).length
                                    }

                                </h3>

                            </div>

                        </div>

                    </div>

                ))}

            </div>

            {/* REGISTRATION FORMS */}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">

                {/* INDIVIDUAL REGISTRATION */}

                <form
                    onSubmit={handleAddPlayer}
                    className={sectionClass}
                >

                    <h2 className="text-xl font-bold flex items-center gap-2">

                        <UserPlus className="text-yellow-400" />

                        Register Player

                    </h2>

                    <label className="block mt-5 mb-2">

                        Player Name

                    </label>

                    <input
                        value={name}
                        onChange={e => setName(e.target.value)}
                        placeholder="Enter player name"
                        className={inputClass}
                        required
                    />

                    <label className="block mt-5 mb-3">

                        Select Category

                    </label>

                    <CategoryOptions
                        value={role}
                        onChange={setRole}
                        name="singleCategory"
                    />

                    <button
                        type="submit"
                        className="w-full bg-yellow-400 hover:bg-yellow-500 text-black font-bold rounded-xl p-3 mt-5"
                    >

                        Register Player

                    </button>

                </form>

                {/* BULK REGISTRATION */}

                <form
                    onSubmit={handleBulkAdd}
                    className={sectionClass}
                >

                    <h2 className="text-xl font-bold flex items-center gap-2">

                        <ListPlus className="text-yellow-400" />

                        Bulk Registration

                    </h2>

                    <label className="block mt-5 mb-2">

                        Player Names

                    </label>

                    <textarea
                        value={bulkNames}
                        onChange={e => setBulkNames(e.target.value)}
                        placeholder={"Player 1\nPlayer 2\nPlayer 3"}
                        rows={5}
                        className={inputClass}
                        required
                    />

                    <p className="text-slate-400 text-sm mt-2">

                        Enter one name per line or separate names with commas.

                    </p>

                    <label className="block mt-5 mb-3">

                        Select Category

                    </label>

                    <CategoryOptions
                        value={bulkRole}
                        onChange={setBulkRole}
                        name="bulkCategory"
                    />

                    <button
                        type="submit"
                        className="w-full bg-blue-600 hover:bg-blue-700 font-bold rounded-xl p-3 mt-5"
                    >

                        Register All Players

                    </button>

                </form>

            </div>

            {/* EDIT PLAYER FORM */}

            {editingId && (

                <form
                    onSubmit={handleEditPlayer}
                    className="bg-slate-900 border border-yellow-400 rounded-xl p-6 mt-6"
                >

                    <h2 className="text-xl font-bold text-yellow-400">

                        Edit Player

                    </h2>

                    <label className="block mt-5 mb-2">

                        Player Name

                    </label>

                    <input
                        value={editName}
                        onChange={e => setEditName(e.target.value)}
                        className={inputClass}
                        required
                    />

                    <label className="block mt-5 mb-3">

                        Player Category

                    </label>

                    <CategoryOptions
                        value={editRole}
                        onChange={setEditRole}
                        name="editCategory"
                    />

                    <div className="flex gap-3 mt-5">

                        <button
                            type="submit"
                            className="bg-yellow-400 text-black font-bold px-5 py-3 rounded-lg flex items-center gap-2"
                        >

                            <Save size={18} />

                            Save Changes

                        </button>

                        <button
                            type="button"
                            onClick={cancelEdit}
                            className="bg-slate-700 px-5 py-3 rounded-lg flex items-center gap-2"
                        >

                            <X size={18} />

                            Cancel

                        </button>

                    </div>

                </form>

            )}

            {/* REGISTERED PLAYERS TABLE */}

            <div className={`${sectionClass} mt-8`}>

                <h2 className="text-xl font-bold">

                    Registered Players ({totalPlayers})

                </h2>

                {/* FILTERS */}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-5 mb-6">

                    <div className="relative">

                        <Search
                            size={20}
                            className="absolute left-3 top-3 text-slate-400"
                        />

                        <input
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            placeholder="Search player or team..."
                            className={`${inputClass} pl-11`}
                        />

                    </div>

                    <select
                        value={categoryFilter}
                        onChange={e => setCategoryFilter(e.target.value)}
                        className={inputClass}
                    >

                        <option value="All">

                            All Categories

                        </option>

                        {allCategories.map(category => (

                            <option
                                key={category}
                                value={category}
                            >

                                {category}

                            </option>

                        ))}

                    </select>

                    <select
                        value={statusFilter}
                        onChange={e => setStatusFilter(e.target.value)}
                        className={inputClass}
                    >

                        <option value="All">All Statuses</option>

                        <option value="Available">Available</option>

                        <option value="Sold">Sold</option>

                        <option value="Unsold">Unsold</option>

                        <option value="Retained">Retained</option>

                    </select>

                </div>

                <p className="text-slate-400 text-sm mb-4">

                    Showing {filteredPlayers.length} of {totalPlayers} players

                </p>

                <div className="overflow-x-auto">

                    <table className="w-full text-left">

                        <thead className="bg-slate-800">

                            <tr>

                                <th className="p-4">S.No</th>
                                <th className="p-4">Player Name</th>
                                <th className="p-4">Category</th>
                                <th className="p-4">Status</th>
                                <th className="p-4">Team</th>
                                <th className="p-4">Points</th>
                                <th className="p-4">Actions</th>

                            </tr>

                        </thead>

                        <tbody>

                            {filteredPlayers.map((player, index) => {

                                const transaction = data.transactions.find(
                                    t => t.playerId === player.id
                                );

                                const team = data.teams.find(
                                    t => t.id === transaction?.teamId
                                );

                                const assigned = isAssignedPlayer(player);

                                return (

                                    <tr
                                        key={player.id}
                                        className="border-b border-slate-800 hover:bg-slate-800/40"
                                    >

                                        <td className="p-4">

                                            {index + 1}

                                        </td>

                                        <td className="p-4 font-bold">

                                            {player.name}

                                        </td>

                                        <td className="p-4 whitespace-nowrap">

                                            {roleIcons[player.role] || "🏏"}{" "}

                                            {player.role}

                                        </td>

                                        <td className="p-4">

                                            <span className={`px-3 py-1 rounded-full text-sm font-bold ${
                                                statusColors[player.status] ||
                                                "bg-slate-700 text-slate-300"
                                            }`}>

                                                {player.status}

                                            </span>

                                            {player.status === "Retained" &&
                                                transaction && (

                                                <p className="text-xs text-purple-300 mt-2">

                                                    {transaction.points === 0
                                                        ? "Direct Retention"
                                                        : "Paid Retention"}

                                                </p>

                                            )}

                                        </td>

                                        <td
                                            className="p-4 font-bold"
                                            style={{
                                                color: team?.color
                                            }}
                                        >

                                            {team?.name ?? "—"}

                                        </td>

                                        <td className={`p-4 font-bold ${
                                            player.status === "Retained"
                                                ? "text-purple-400"
                                                : "text-green-400"
                                        }`}>

                                            {transaction
                                                ? transaction.points.toLocaleString("en-IN")
                                                : "—"}

                                        </td>

                                        <td className="p-4">

                                            <div className="flex items-center gap-4">

                                                <button
                                                    onClick={() => startEdit(player)}
                                                    className="text-blue-400 hover:text-blue-300 flex items-center gap-1"
                                                >

                                                    <Pencil size={17} />

                                                    Edit

                                                </button>

                                                <button
                                                    disabled={assigned}
                                                    onClick={() => handleDelete(player)}
                                                    title={
                                                        assigned
                                                            ? "Undo allocation before deleting"
                                                            : "Delete player"
                                                    }
                                                    className="text-red-400 hover:text-red-300 disabled:opacity-30 disabled:cursor-not-allowed flex items-center gap-1"
                                                >

                                                    <Trash2 size={17} />

                                                    Delete

                                                </button>

                                                {player.status === "Unsold" && (

                                                    <button
                                                        onClick={() => handleMakeAvailable(player)}
                                                        className="text-orange-400 hover:text-orange-300 flex items-center gap-1 whitespace-nowrap"
                                                    >

                                                        <RotateCcw size={17} />

                                                        Re-Auction

                                                    </button>

                                                )}

                                            </div>

                                        </td>

                                    </tr>

                                );
                            })}

                            {filteredPlayers.length === 0 && (

                                <tr>

                                    <td
                                        colSpan={7}
                                        className="p-12 text-center text-slate-400"
                                    >

                                        No players found

                                    </td>

                                </tr>

                            )}

                        </tbody>

                    </table>

                </div>

            </div>

        </div>

    );
}

export default Players;