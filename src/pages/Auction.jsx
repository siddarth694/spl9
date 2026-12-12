import { useState } from "react";

import { useAuction } from "../context/AuctionContext.jsx";

import { roleIcons } from "../utils/storage.js";

import TeamCard from "../components/TeamCard.jsx";

import {
    Gavel,
    Search,
    CheckCircle,
    XCircle,
    RotateCcw,
    ShieldCheck,
    Users
} from "lucide-react";

function Auction() {

    const {
        data,
        getBasePrice,
        getMaxBid,
        getTeamPlayers,
        getRemainingPoints,
        getRetainedCount,
        canRetainPlayer,
        canBuyPlayer,
        sellPlayer,
        retainPlayer,
        markUnsold,
        reAuctionAll
    } = useAuction();

    const [search, setSearch] = useState("");
    const [playerId, setPlayerId] = useState("");
    const [teamId, setTeamId] = useState("");
    const [points, setPoints] = useState("");
    const [mode, setMode] = useState("Sold");

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const selectedPlayer = data.players.find(
        p => p.id === playerId &&
            p.status === "Available"
    );

    const selectedTeam = data.teams.find(
        t => t.id === Number(teamId)
    );

    const availablePlayers = data.players.filter(
        p =>
            p.status === "Available" &&
            p.name.toLowerCase().includes(
                search.toLowerCase()
            )
    );

    const unsoldCount = data.players.filter(
        p => p.status === "Unsold"
    ).length;

    const basePrice = selectedPlayer
        ? getBasePrice(selectedPlayer.role)
        : 0;

    const maxBid = selectedTeam
        ? getMaxBid(selectedTeam.id)
        : 0;

    const isRetention = mode !== "Sold";

    const finalPoints = mode === "Direct"
        ? 0
        : Number(points);

    const minimumPoints = mode === "Sold"
        ? basePrice
        : mode === "Paid" ? 1 : 0;

    function selectPlayer(player) {

        setPlayerId(player.id);
        setTeamId("");
        setMode("Sold");
        setPoints(String(getBasePrice(player.role)));
        setMessage("");
        setError("");
    }

    function changeMode(newMode) {

        setMode(newMode);
        setTeamId("");
        setError("");

        setPoints(
            newMode === "Sold"
                ? String(basePrice)
                : newMode === "Direct"
                    ? "0"
                    : ""
        );
    }

    function resetSelection() {

        setPlayerId("");
        setTeamId("");
        setPoints("");
        setMode("Sold");
    }

    function handleConfirm() {

        setError("");
        setMessage("");

        try {

            if (!selectedPlayer || !selectedTeam) {
                throw new Error("Select player and team");
            }

            if (
                mode !== "Direct" &&
                points.trim() === ""
            ) {
                throw new Error("Enter points");
            }

            if (
                !Number.isSafeInteger(finalPoints) ||
                finalPoints < minimumPoints
            ) {
                throw new Error(
                    `Minimum allowed points: ${minimumPoints}`
                );
            }

            const confirmed = window.confirm(
                `${isRetention ? "Retain" : "Sell"} ` +
                `${selectedPlayer.name} to ${selectedTeam.name} ` +
                `for ${finalPoints} points?`
            );

            if (!confirmed) return;

            if (isRetention) {

                retainPlayer(
                    selectedPlayer.id,
                    selectedTeam.id,
                    finalPoints
                );

            } else {

                sellPlayer(
                    selectedPlayer.id,
                    selectedTeam.id,
                    finalPoints
                );
            }

            setMessage(
                `${selectedPlayer.name} ${
                    isRetention ? "RETAINED" : "SOLD"
                } by ${selectedTeam.name} for ${finalPoints} points`
            );

            resetSelection();

        } catch (err) {

            setError(err.message);
        }
    }

    function handleUnsold() {

        if (!selectedPlayer) return;

        if (!window.confirm(
            `Mark ${selectedPlayer.name} as Unsold?`
        )) return;

        try {

            markUnsold(selectedPlayer.id);

            setMessage(
                `${selectedPlayer.name} marked as UNSOLD`
            );

            setError("");
            resetSelection();

        } catch (err) {

            setError(err.message);
        }
    }

    function handleReAuction() {

        if (!window.confirm(
            "Bring all unsold players back to auction?"
        )) return;

        try {

            reAuctionAll();
            setMessage("Unsold players are available again");
            setError("");

        } catch (err) {

            setError(err.message);
        }
    }

    const validBid = Boolean(
        selectedPlayer &&
        selectedTeam &&
        (mode === "Direct" || points.trim() !== "") &&
        Number.isSafeInteger(finalPoints) &&
        finalPoints >= minimumPoints &&
        finalPoints <= maxBid &&
        finalPoints <= getRemainingPoints(selectedTeam.id) &&
        (
            isRetention
                ? canRetainPlayer(
                    selectedTeam.id,
                    selectedPlayer.id
                )
                : canBuyPlayer(
                    selectedTeam.id,
                    selectedPlayer.id
                )
        )
    );

    return (

        <div className="p-6 max-w-[1600px] mx-auto">

            <h1 className="text-3xl font-bold flex items-center gap-3">

                <Gavel className="text-yellow-400" />

                SPL Season 9 Auction

            </h1>

            <p className="text-slate-400 mt-2">

                Manage auction sales and player retentions

            </p>

            {message && (
                <div className="mt-5 p-4 bg-green-500/10 border border-green-500 rounded-xl text-green-400 font-bold">
                    {message}
                </div>
            )}

            {error && (
                <div className="mt-5 p-4 bg-red-500/10 border border-red-500 rounded-xl text-red-400">
                    {error}
                </div>
            )}

            {/* Retention overview */}

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6">

                {data.teams.map(team => {

                    const count = getRetainedCount(team.id);

                    return (

                        <div
                            key={team.id}
                            className="bg-slate-900 border border-slate-700 rounded-xl p-5"
                        >

                            <h3 className="font-bold">

                                {team.name}

                            </h3>

                            <p className="text-slate-400 mt-2">

                                Retained Players

                            </p>

                            <h2 className="text-3xl font-bold text-purple-400">

                                {count}/2

                            </h2>

                            <div className="flex gap-2 mt-3">

                                {[0, 1].map(slot => (

                                    <div
                                        key={slot}
                                        className={`h-2 flex-1 rounded-full ${
                                            slot < count
                                                ? "bg-purple-500"
                                                : "bg-slate-700"
                                        }`}
                                    />

                                ))}

                            </div>

                            <p className={`text-sm mt-3 ${
                                count >= 2
                                    ? "text-red-400"
                                    : "text-green-400"
                            }`}>

                                {count >= 2
                                    ? "Retention limit reached"
                                    : `${2 - count} slots remaining`}

                            </p>

                        </div>

                    );
                })}

            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-8">

                {/* Available Players */}

                <div className="bg-slate-900 border border-slate-700 rounded-xl p-5">

                    <h2 className="text-xl font-bold flex gap-2 items-center">

                        <Users className="text-yellow-400" />

                        Available Players

                    </h2>

                    <div className="relative mt-4">

                        <Search
                            size={20}
                            className="absolute left-3 top-3 text-slate-400"
                        />

                        <input
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            placeholder="Search player..."
                            className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 pl-11"
                        />

                    </div>

                    <div className="max-h-[600px] overflow-y-auto space-y-2 mt-4">

                        {availablePlayers.map(player => (

                            <button
                                key={player.id}
                                onClick={() => selectPlayer(player)}
                                className={`w-full text-left p-4 rounded-xl border ${
                                    playerId === player.id
                                        ? "border-yellow-400 bg-yellow-400/10"
                                        : "border-slate-700 bg-slate-800"
                                }`}
                            >

                                <h3 className="font-bold">

                                    {player.name}

                                </h3>

                                <p className="text-sm text-slate-400 mt-1">

                                    {roleIcons[player.role]} {player.role}

                                </p>

                                <p className="text-yellow-400 text-sm mt-2">

                                    Base: {getBasePrice(player.role)} points

                                </p>

                            </button>

                        ))}

                        {availablePlayers.length === 0 && (

                            <p className="text-slate-400 text-center p-6">

                                No available players

                            </p>

                        )}

                    </div>

                    <button
                        disabled={unsoldCount === 0}
                        onClick={handleReAuction}
                        className="w-full mt-5 bg-orange-600 hover:bg-orange-700 disabled:opacity-30 rounded-xl p-3 font-bold flex items-center justify-center gap-2"
                    >

                        <RotateCcw size={18} />

                        Re-Auction Unsold ({unsoldCount})

                    </button>

                </div>

                {/* Auction Controls */}

                <div className="lg:col-span-2 bg-slate-900 border border-slate-700 rounded-xl p-6">

                    {!selectedPlayer ? (

                        <div className="text-center py-24 text-slate-400">

                            <Gavel size={70} className="mx-auto mb-5 opacity-40" />

                            <h2 className="text-2xl font-bold">

                                Select a Player

                            </h2>

                        </div>

                    ) : (

                        <>

                            <div className="text-center bg-slate-800 rounded-xl p-6">

                                <span className="text-6xl">

                                    {roleIcons[selectedPlayer.role]}

                                </span>

                                <h2 className="text-4xl font-bold mt-4">

                                    {selectedPlayer.name}

                                </h2>

                                <p className="text-yellow-400 text-xl mt-2">

                                    {selectedPlayer.role}

                                </p>

                                <p className="text-slate-400 mt-3">

                                    Auction Base Price: {basePrice} points

                                </p>

                            </div>

                            {/* Allocation Type */}

                            <h3 className="font-bold text-xl mt-6 mb-3">

                                Allocation Type

                            </h3>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">

                                {[
                                    ["Sold", "Normal Sale", "💰"],
                                    ["Paid", "Paid Retention", "🛡️"],
                                    ["Direct", "Direct Retention", "🎁"]
                                ].map(([value, label, symbol]) => (

                                    <button
                                        key={value}
                                        onClick={() => changeMode(value)}
                                        className={`rounded-xl p-4 border-2 ${
                                            mode === value
                                                ? value === "Sold"
                                                    ? "border-green-400 bg-green-500/10"
                                                    : "border-purple-400 bg-purple-500/10"
                                                : "border-slate-700 bg-slate-800"
                                        }`}
                                    >

                                        <span className="text-3xl">

                                            {symbol}

                                        </span>

                                        <p className="font-bold mt-2">

                                            {label}

                                        </p>

                                        {value === "Direct" && (

                                            <p className="text-purple-400 text-sm mt-1">

                                                Zero Points

                                            </p>

                                        )}

                                    </button>

                                ))}

                            </div>

                            {isRetention && (

                                <div className="bg-purple-500/10 border border-purple-500/40 rounded-xl p-4 mt-4 text-purple-300">

                                    Maximum 2 retained players per team.
                                    Category base price does not apply.

                                </div>

                            )}

                            {/* Team Selection */}

                            <h3 className="text-xl font-bold mt-6 mb-3">

                                Select Team

                            </h3>

                            <div className="grid grid-cols-2 gap-3">

                                {data.teams.map(team => {

                                    const allowed = isRetention
                                        ? canRetainPlayer(
                                            team.id,
                                            selectedPlayer.id
                                        )
                                        : canBuyPlayer(
                                            team.id,
                                            selectedPlayer.id
                                        );

                                    return (

                                        <button
                                            key={team.id}
                                            disabled={!allowed}
                                            onClick={() => setTeamId(team.id)}
                                            className={`text-left p-4 rounded-xl border-2 disabled:opacity-40 disabled:cursor-not-allowed ${
                                                Number(teamId) === team.id
                                                    ? "border-yellow-400 bg-slate-700"
                                                    : "border-slate-700 bg-slate-800"
                                            }`}
                                        >

                                            <h3 className="font-bold">

                                                {team.name}

                                            </h3>

                                            <p className="text-green-400 mt-2">

                                                Remaining: {getRemainingPoints(team.id)}

                                            </p>

                                            <p className="text-slate-400 text-sm mt-1">

                                                Squad: {getTeamPlayers(team.id).length}/{data.settings.maxSquadSize}

                                            </p>

                                            <p className="text-purple-400 text-sm mt-1">

                                                Retained: {getRetainedCount(team.id)}/2

                                            </p>

                                            {isRetention &&
                                                getRetainedCount(team.id) >= 2 && (

                                                <p className="text-red-400 text-sm mt-2">

                                                    Retention limit reached

                                                </p>

                                            )}

                                        </button>

                                    );
                                })}

                            </div>

                            {/* Points */}

                            <h3 className="font-bold text-xl mt-6 mb-3">

                                {isRetention
                                    ? "Retention Points"
                                    : "Sold Points"}

                            </h3>

                            {mode === "Direct" ? (

                                <div className="bg-purple-500/10 border border-purple-500 rounded-xl p-5">

                                    <h2 className="text-3xl font-bold text-purple-400">

                                        0 Points

                                    </h2>

                                    <p className="text-slate-400 mt-2">

                                        No points will be deducted from the team.

                                    </p>

                                </div>

                            ) : (

                                <input
                                    type="number"
                                    min={minimumPoints}
                                    max={selectedTeam ? maxBid : undefined}
                                    step="1"
                                    value={points}
                                    onChange={e => setPoints(e.target.value)}
                                    placeholder="Enter points"
                                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-4 text-2xl font-bold"
                                />

                            )}

                            {selectedTeam && (

                                <div className="bg-slate-800 rounded-xl p-4 mt-4 space-y-3">

                                    <p>

                                        Maximum Allowed: {maxBid}

                                    </p>

                                    <p>

                                        Points Deducted: {Number.isFinite(finalPoints) ? finalPoints : 0}

                                    </p>

                                    <p className="text-green-400 font-bold">

                                        Remaining After Allocation: {
                                            getRemainingPoints(selectedTeam.id) -
                                            (Number.isFinite(finalPoints) ? finalPoints : 0)
                                        }

                                    </p>

                                </div>

                            )}

                            {/* Confirmation Buttons */}

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">

                                <button
                                    disabled={!validBid}
                                    onClick={handleConfirm}
                                    className={`rounded-xl p-4 font-bold text-lg flex items-center justify-center gap-2 disabled:opacity-30 ${
                                        isRetention
                                            ? "bg-purple-600 hover:bg-purple-700"
                                            : "bg-green-600 hover:bg-green-700"
                                    }`}
                                >

                                    {isRetention
                                        ? <ShieldCheck />
                                        : <CheckCircle />}

                                    {isRetention
                                        ? "CONFIRM RETENTION"
                                        : "MARK SOLD"}

                                </button>

                                <button
                                    onClick={handleUnsold}
                                    className="bg-red-600 hover:bg-red-700 rounded-xl p-4 font-bold text-lg flex items-center justify-center gap-2"
                                >

                                    <XCircle />

                                    MARK UNSOLD

                                </button>

                            </div>

                        </>

                    )}

                </div>

            </div>

            {/* Team Cards */}

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mt-8">

                {data.teams.map(team => (

                    <TeamCard
                        key={team.id}
                        team={team}
                    />

                ))}

            </div>

        </div>
    );
}

export default Auction;