import { useState } from "react";
import { useAuction } from "../context/AuctionContext.jsx";
import { roleIcons } from "../utils/storage.js";

import {
    History as HistoryIcon,
    Search,
    Pencil,
    Undo2,
    Save,
    X
} from "lucide-react";

function History() {

    const {
        data,
        editSale,
        undoSale,
        getBasePrice
    } = useAuction();

    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("All");

    const [editingId, setEditingId] = useState(null);
    const [teamId, setTeamId] = useState("");
    const [points, setPoints] = useState("");

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const editingTransaction = data.transactions.find(
        t => t.id === editingId
    );

    const editingPlayer = data.players.find(
        p => p.id === editingTransaction?.playerId
    );

    const isRetained =
        editingTransaction?.type === "Retained";

    const minimumPoints = isRetained
        ? 0
        : editingPlayer
            ? getBasePrice(editingPlayer.role)
            : 0;

    const soldCount = data.transactions.filter(
        t => t.type !== "Retained"
    ).length;

    const retainedCount = data.transactions.filter(
        t => t.type === "Retained"
    ).length;

    const totalPoints = data.transactions.reduce(
        (sum, t) => sum + t.points,
        0
    );

    const highestBid = Math.max(
        0,
        ...data.transactions
            .filter(t => t.type !== "Retained")
            .map(t => t.points)
    );

    function handleEdit(transaction) {

        setEditingId(transaction.id);
        setTeamId(String(transaction.teamId));
        setPoints(String(transaction.points));
        setMessage("");
        setError("");
    }

    function cancelEdit() {

        setEditingId(null);
        setTeamId("");
        setPoints("");
    }

    function handleUpdate(e) {

        e.preventDefault();

        setError("");
        setMessage("");

        try {

            if (
                points.trim() === "" ||
                !Number.isSafeInteger(Number(points)) ||
                Number(points) < minimumPoints
            ) {
                throw new Error(
                    `Minimum allowed points: ${minimumPoints}`
                );
            }

            editSale(
                editingId,
                Number(teamId),
                Number(points)
            );

            setMessage(
                isRetained
                    ? "Retention updated successfully"
                    : "Sale updated successfully"
            );

            cancelEdit();

        } catch (err) {

            setError(err.message);
        }
    }

    function handleUndo(transaction) {

        const player = data.players.find(
            p => p.id === transaction.playerId
        );

        const retained = transaction.type === "Retained";

        if (!window.confirm(
            `Undo ${retained ? "retention" : "sale"} of ` +
            `${player?.name}? Refund ${transaction.points} points?`
        )) return;

        try {

            undoSale(transaction.id);

            if (editingId === transaction.id) {
                cancelEdit();
            }

            setError("");

            setMessage(
                `${player?.name} is available again. ` +
                `${transaction.points} points refunded.`
            );

        } catch (err) {

            setError(err.message);
        }
    }

    const filteredTransactions = [...data.transactions]
        .reverse()
        .filter(transaction => {

            const player = data.players.find(
                p => p.id === transaction.playerId
            );

            const team = data.teams.find(
                t => t.id === transaction.teamId
            );

            const type = transaction.type ?? "Sold";

            const text = `
                ${player?.name || ""}
                ${player?.role || ""}
                ${team?.name || ""}
                ${type}
            `.toLowerCase();

            return (
                text.includes(search.trim().toLowerCase()) &&
                (filter === "All" || type === filter)
            );
        });

    return (

        <div className="p-6 max-w-[1600px] mx-auto">

            <h1 className="text-3xl font-bold flex items-center gap-3">

                <HistoryIcon className="text-yellow-400" />

                Auction History

            </h1>

            <p className="text-slate-400 mt-2">
                Manage auction sales and player retentions
            </p>

            {message && (
                <div className="mt-5 p-4 rounded-xl bg-green-500/10 border border-green-500 text-green-400">
                    {message}
                </div>
            )}

            {error && (
                <div className="mt-5 p-4 rounded-xl bg-red-500/10 border border-red-500 text-red-400">
                    {error}
                </div>
            )}

            {/* Statistics */}

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6">

                {[
                    ["Sold Players", soldCount, "text-green-400"],
                    ["Retained Players", retainedCount, "text-purple-400"],
                    ["Total Points Spent", totalPoints, "text-yellow-400"],
                    ["Highest Auction Bid", highestBid, "text-blue-400"]
                ].map(([label, value, color]) => (

                    <div
                        key={label}
                        className="bg-slate-900 border border-slate-700 rounded-xl p-5"
                    >

                        <p className="text-slate-400">
                            {label}
                        </p>

                        <h2 className={`text-3xl font-bold mt-2 ${color}`}>
                            {value.toLocaleString("en-IN")}
                        </h2>

                    </div>

                ))}

            </div>

            {/* Edit Transaction */}

            {editingTransaction && (

                <form
                    onSubmit={handleUpdate}
                    className="bg-slate-900 border border-yellow-400 rounded-xl p-6 mt-6"
                >

                    <h2 className="text-xl font-bold text-yellow-400">

                        Edit {isRetained ? "Retention" : "Sale"}

                    </h2>

                    <div className="bg-slate-800 rounded-xl p-4 mt-4">

                        <h3 className="text-xl font-bold">

                            {editingPlayer?.name}

                        </h3>

                        <p className="text-slate-400 mt-2">

                            {roleIcons[editingPlayer?.role]}{" "}
                            {editingPlayer?.role}

                        </p>

                        <p className="mt-2">

                            Previous Points: {editingTransaction.points}

                        </p>

                        {isRetained ? (

                            <p className="text-purple-400 mt-2">

                                Zero points = Direct retention.
                                Positive points = Paid retention.

                            </p>

                        ) : (

                            <p className="text-yellow-400 mt-2">

                                Category Base Price: {minimumPoints}

                            </p>

                        )}

                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5">

                        <div>

                            <label className="block mb-2">

                                Team

                            </label>

                            <select
                                value={teamId}
                                onChange={e => setTeamId(e.target.value)}
                                className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3"
                                required
                            >

                                {data.teams.map(team => (

                                    <option
                                        key={team.id}
                                        value={team.id}
                                    >

                                        {team.name}

                                    </option>

                                ))}

                            </select>

                        </div>

                        <div>

                            <label className="block mb-2">

                                {isRetained
                                    ? "Retention Points"
                                    : "Sold Points"}

                            </label>

                            <input
                                type="number"
                                min={minimumPoints}
                                step="1"
                                value={points}
                                onChange={e => setPoints(e.target.value)}
                                required
                                className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3"
                            />

                        </div>

                    </div>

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

            {/* Transaction Table */}

            <div className="bg-slate-900 border border-slate-700 rounded-xl p-6 mt-8">

                <h2 className="text-xl font-bold mb-5">

                    All Transactions ({data.transactions.length})

                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">

                    <div className="relative">

                        <Search
                            size={20}
                            className="absolute left-3 top-3 text-slate-400"
                        />

                        <input
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            placeholder="Search player, category or team..."
                            className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 pl-11"
                        />

                    </div>

                    <select
                        value={filter}
                        onChange={e => setFilter(e.target.value)}
                        className="bg-slate-800 border border-slate-700 rounded-lg p-3"
                    >

                        <option value="All">All Transactions</option>

                        <option value="Sold">Sold Players</option>

                        <option value="Retained">Retained Players</option>

                    </select>

                </div>

                <div className="overflow-x-auto">

                    <table className="w-full text-left">

                        <thead className="bg-slate-800">

                            <tr>

                                <th className="p-4">S.No</th>
                                <th className="p-4">Player</th>
                                <th className="p-4">Category</th>
                                <th className="p-4">Team</th>
                                <th className="p-4">Type</th>
                                <th className="p-4">Points</th>
                                <th className="p-4">Time</th>
                                <th className="p-4">Actions</th>

                            </tr>

                        </thead>

                        <tbody>

                            {filteredTransactions.map((transaction, index) => {

                                const player = data.players.find(
                                    p => p.id === transaction.playerId
                                );

                                const team = data.teams.find(
                                    t => t.id === transaction.teamId
                                );

                                const retained =
                                    transaction.type === "Retained";

                                return (

                                    <tr
                                        key={transaction.id}
                                        className="border-b border-slate-800 hover:bg-slate-800/40"
                                    >

                                        <td className="p-4">

                                            {index + 1}

                                        </td>

                                        <td className="p-4 font-bold">

                                            {player?.name || "Unknown"}

                                        </td>

                                        <td className="p-4">

                                            {roleIcons[player?.role]}{" "}
                                            {player?.role}

                                        </td>

                                        <td
                                            className="p-4 font-bold"
                                            style={{ color: team?.color }}
                                        >

                                            {team?.name || "Unknown"}

                                        </td>

                                        <td className="p-4">

                                            <span className={`px-3 py-1 rounded-full text-sm font-bold ${
                                                retained
                                                    ? "bg-purple-500/10 text-purple-400"
                                                    : "bg-green-500/10 text-green-400"
                                            }`}>

                                                {retained
                                                    ? "Retained"
                                                    : "Sold"}

                                            </span>

                                            {retained && (

                                                <p className="text-xs text-slate-400 mt-2">

                                                    {transaction.points === 0
                                                        ? "Direct"
                                                        : "Paid"}

                                                </p>

                                            )}

                                        </td>

                                        <td className={`p-4 font-bold ${
                                            retained
                                                ? "text-purple-400"
                                                : "text-green-400"
                                        }`}>

                                            {transaction.points.toLocaleString("en-IN")}

                                        </td>

                                        <td className="p-4 text-sm text-slate-400">

                                            {new Date(transaction.date)
                                                .toLocaleString("en-IN")}

                                        </td>

                                        <td className="p-4">

                                            <div className="flex gap-4">

                                                <button
                                                    onClick={() => handleEdit(transaction)}
                                                    className="text-blue-400 flex items-center gap-1"
                                                >

                                                    <Pencil size={17} />

                                                    Edit

                                                </button>

                                                <button
                                                    onClick={() => handleUndo(transaction)}
                                                    className="text-red-400 flex items-center gap-1"
                                                >

                                                    <Undo2 size={17} />

                                                    Undo

                                                </button>

                                            </div>

                                        </td>

                                    </tr>

                                );
                            })}

                            {filteredTransactions.length === 0 && (

                                <tr>

                                    <td
                                        colSpan={8}
                                        className="p-12 text-center text-slate-400"
                                    >

                                        No transactions found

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

export default History;