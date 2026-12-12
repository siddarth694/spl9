import { Link } from "react-router-dom";

import { useAuction } from "../context/AuctionContext.jsx";

import TeamCard from "../components/TeamCard.jsx";

import {
    roles,
    roleIcons,
    MAX_RETENTIONS
} from "../utils/storage.js";

import {
    Trophy,
    Users,
    UserCheck,
    UserX,
    ShieldCheck,
    Wallet,
    Gavel,
    TrendingUp,
    ArrowRight,
    Clock,
    LayoutDashboard
} from "lucide-react";

const format = value =>
    value.toLocaleString("en-IN");

function StatCard({ label, value, Icon, color }) {

    return (

        <div className="bg-slate-900 border border-slate-700 rounded-xl p-5">

            <div className="flex items-center justify-between gap-3">

                <p className="text-slate-400 text-sm">

                    {label}

                </p>

                <Icon size={23} className={color} />

            </div>

            <h2 className={`text-3xl font-bold mt-3 ${color}`}>

                {value}

            </h2>

        </div>

    );
}

function Dashboard() {

    const {
        data,
        getTeamPlayers,
        getRetainedCount,
        getBasePrice
    } = useAuction();

    // PLAYER STATISTICS

    const totalPlayers = data.players.length;

    const availablePlayers = data.players.filter(
        p => p.status === "Available"
    ).length;

    const soldPlayers = data.players.filter(
        p => p.status === "Sold"
    ).length;

    const unsoldPlayers = data.players.filter(
        p => p.status === "Unsold"
    ).length;

    const retainedPlayers = data.players.filter(
        p => p.status === "Retained"
    ).length;

    const allocatedPlayers =
        soldPlayers + retainedPlayers;

    const maximumRetentions =
        data.teams.length * MAX_RETENTIONS;

    // TRANSACTION STATISTICS

    const saleTransactions = data.transactions.filter(
        t => t.type !== "Retained"
    );

    const retentionTransactions = data.transactions.filter(
        t => t.type === "Retained"
    );

    const directRetentions = retentionTransactions.filter(
        t => t.points === 0
    ).length;

    const paidRetentions = retentionTransactions.filter(
        t => t.points > 0
    ).length;

    // BUDGET STATISTICS

    const totalBudget = data.teams.reduce(
        (sum, team) => sum + team.budget,
        0
    );

    const auctionSpent = saleTransactions.reduce(
        (sum, t) => sum + t.points,
        0
    );

    const retentionSpent = retentionTransactions.reduce(
        (sum, t) => sum + t.points,
        0
    );

    const totalSpent =
        auctionSpent + retentionSpent;

    const totalRemaining =
        totalBudget - totalSpent;

    // AUCTION PROGRESS

    const processedPlayers =
        allocatedPlayers + unsoldPlayers;

    const auctionProgress = totalPlayers > 0
        ? (processedPlayers / totalPlayers) * 100
        : 0;

    const teamsCompleted = data.teams.filter(
        team =>
            getTeamPlayers(team.id).length >=
            data.settings.minSquadSize
    ).length;

    const highestTransaction = [...saleTransactions]
        .sort((a, b) => b.points - a.points)[0];

    const highestPlayer = data.players.find(
        p => p.id === highestTransaction?.playerId
    );

    const highestTeam = data.teams.find(
        t => t.id === highestTransaction?.teamId
    );

    const recentTransactions = [...data.transactions]
        .reverse()
        .slice(0, 8);

    return (

        <div className="p-6 max-w-[1600px] mx-auto">

            {/* HERO SECTION */}

            <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 border border-yellow-400/30 rounded-2xl p-8">

                <div className="flex flex-wrap items-center justify-between gap-6">

                    <div>

                        <div className="flex items-center gap-2 text-yellow-400 font-bold">

                            <LayoutDashboard size={20} />

                            AUCTION CONTROL CENTER

                        </div>

                        <h1 className="text-4xl md:text-5xl font-black mt-4">

                            SPL SEASON 9

                        </h1>

                        <h2 className="text-xl text-yellow-400 mt-3">

                            Suraiahpalli Premier League

                        </h2>

                        <p className="text-slate-400 mt-3">

                            Player Auction & Retention Management

                        </p>

                        <Link
                            to="/auction"
                            className="inline-flex items-center gap-2 bg-yellow-400 hover:bg-yellow-500 text-black font-bold rounded-xl px-6 py-3 mt-6"
                        >

                            <Gavel size={20} />

                            Open Auction

                            <ArrowRight size={18} />

                        </Link>

                    </div>

                    <Trophy
                        size={110}
                        className="text-yellow-400 opacity-80"
                    />

                </div>

            </div>

            {/* PLAYER STATISTICS */}

            <h2 className="text-xl font-bold mt-8 mb-4">

                Player Overview

            </h2>

            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">

                <StatCard
                    label="Registered Players"
                    value={totalPlayers}
                    Icon={Users}
                    color="text-white"
                />

                <StatCard
                    label="Available Players"
                    value={availablePlayers}
                    Icon={Users}
                    color="text-blue-400"
                />

                <StatCard
                    label="Sold Players"
                    value={soldPlayers}
                    Icon={UserCheck}
                    color="text-green-400"
                />

                <StatCard
                    label="Retained Players"
                    value={retainedPlayers}
                    Icon={ShieldCheck}
                    color="text-purple-400"
                />

                <StatCard
                    label="Unsold Players"
                    value={unsoldPlayers}
                    Icon={UserX}
                    color="text-red-400"
                />

                <StatCard
                    label="Total Allocated"
                    value={allocatedPlayers}
                    Icon={UserCheck}
                    color="text-yellow-400"
                />

            </div>

            {/* AUCTION PROGRESS */}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">

                <div className="bg-slate-900 border border-slate-700 rounded-xl p-6">

                    <h2 className="text-xl font-bold flex items-center gap-2">

                        <TrendingUp className="text-yellow-400" />

                        Auction Progress

                    </h2>

                    <div className="flex justify-between mt-5">

                        <span className="text-slate-400">

                            Processed Players

                        </span>

                        <span className="font-bold">

                            {processedPlayers}/{totalPlayers}

                        </span>

                    </div>

                    <div className="h-4 bg-slate-800 rounded-full overflow-hidden flex mt-4">

                        {totalPlayers > 0 && (

                            <>

                                <div
                                    className="bg-green-500 h-full"
                                    style={{
                                        width: `${
                                            soldPlayers /
                                            totalPlayers * 100
                                        }%`
                                    }}
                                />

                                <div
                                    className="bg-purple-500 h-full"
                                    style={{
                                        width: `${
                                            retainedPlayers /
                                            totalPlayers * 100
                                        }%`
                                    }}
                                />

                                <div
                                    className="bg-red-500 h-full"
                                    style={{
                                        width: `${
                                            unsoldPlayers /
                                            totalPlayers * 100
                                        }%`
                                    }}
                                />

                            </>

                        )}

                    </div>

                    <div className="flex flex-wrap gap-4 text-sm mt-4">

                        <span className="text-green-400">

                            ● Sold

                        </span>

                        <span className="text-purple-400">

                            ● Retained

                        </span>

                        <span className="text-red-400">

                            ● Unsold

                        </span>

                        <span className="text-slate-400">

                            ● Available

                        </span>

                    </div>

                    <h3 className="text-3xl font-bold text-yellow-400 mt-5">

                        {auctionProgress.toFixed(1)}%

                    </h3>

                    <p className="text-slate-400 mt-2">

                        Players processed

                    </p>

                </div>

                <div className="bg-slate-900 border border-slate-700 rounded-xl p-6">

                    <h2 className="text-xl font-bold flex items-center gap-2">

                        <Trophy className="text-yellow-400" />

                        Squad Completion

                    </h2>

                    <h3 className="text-4xl font-bold text-green-400 mt-5">

                        {teamsCompleted}/{data.teams.length}

                    </h3>

                    <p className="text-slate-400 mt-2">

                        Teams meeting minimum squad requirement

                    </p>

                    <div className="space-y-4 mt-5">

                        {data.teams.map(team => {

                            const count =
                                getTeamPlayers(team.id).length;

                            const completed =
                                count >= data.settings.minSquadSize;

                            return (

                                <div
                                    key={team.id}
                                    className="flex justify-between items-center"
                                >

                                    <span>

                                        {team.name}

                                    </span>

                                    <span className={`font-bold ${
                                        completed
                                            ? "text-green-400"
                                            : "text-yellow-400"
                                    }`}>

                                        {count}/{data.settings.minSquadSize}

                                        {completed ? " ✓" : ""}

                                    </span>

                                </div>

                            );
                        })}

                    </div>

                </div>

            </div>

            {/* LEAGUE RETENTION OVERVIEW */}

            <div className="bg-purple-500/5 border border-purple-500/40 rounded-xl p-6 mt-6">

                <h2 className="text-xl font-bold text-purple-400 flex items-center gap-2">

                    <ShieldCheck />

                    League Retention Overview

                </h2>

                <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mt-5">

                    {[
                        [
                            "Total Retained",
                            `${retainedPlayers}/${maximumRetentions}`
                        ],
                        [
                            "Direct Retentions",
                            directRetentions
                        ],
                        [
                            "Paid Retentions",
                            paidRetentions
                        ],
                        [
                            "Slots Remaining",
                            maximumRetentions - retainedPlayers
                        ],
                        [
                            "Retention Points",
                            format(retentionSpent)
                        ]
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

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-5">

                    {data.teams.map(team => {

                        const count =
                            getRetainedCount(team.id);

                        return (

                            <div
                                key={team.id}
                                className="bg-slate-900 rounded-xl p-4"
                                style={{
                                    borderTop: `3px solid ${team.color}`
                                }}
                            >

                                <div className="flex justify-between gap-2">

                                    <span className="font-bold">

                                        {team.name}

                                    </span>

                                    <span className="text-purple-400 font-bold">

                                        {count}/{MAX_RETENTIONS}

                                    </span>

                                </div>

                                <div className="flex gap-2 mt-4">

                                    {Array.from(
                                        { length: MAX_RETENTIONS },
                                        (_, index) => (

                                            <div
                                                key={index}
                                                className={`h-2 flex-1 rounded-full ${
                                                    index < count
                                                        ? "bg-purple-500"
                                                        : "bg-slate-700"
                                                }`}
                                            />

                                        )
                                    )}

                                </div>

                            </div>

                        );
                    })}

                </div>

            </div>

            {/* LEAGUE BUDGET */}

            <h2 className="text-xl font-bold mt-8 mb-4">

                League Budget Overview

            </h2>

            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">

                <StatCard
                    label="Total Budget"
                    value={format(totalBudget)}
                    Icon={Wallet}
                    color="text-yellow-400"
                />

                <StatCard
                    label="Auction Spent"
                    value={format(auctionSpent)}
                    Icon={Gavel}
                    color="text-blue-400"
                />

                <StatCard
                    label="Retention Spent"
                    value={format(retentionSpent)}
                    Icon={ShieldCheck}
                    color="text-purple-400"
                />

                <StatCard
                    label="Total Spent"
                    value={format(totalSpent)}
                    Icon={Wallet}
                    color="text-red-400"
                />

                <StatCard
                    label="Remaining Points"
                    value={format(totalRemaining)}
                    Icon={Wallet}
                    color="text-green-400"
                />

            </div>

            {/* TEAM CARDS */}

            <h2 className="text-xl font-bold mt-8 mb-4">

                Team Overview

            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">

                {data.teams.map(team => (

                    <TeamCard
                        key={team.id}
                        team={team}
                    />

                ))}

            </div>

            {/* CATEGORY OVERVIEW */}

            <h2 className="text-xl font-bold mt-8 mb-4">

                Player Category Overview

            </h2>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">

                {roles.map(role => {

                    const categoryPlayers = data.players.filter(
                        p => p.role === role
                    );

                    const available = categoryPlayers.filter(
                        p => p.status === "Available"
                    ).length;

                    const sold = categoryPlayers.filter(
                        p => p.status === "Sold"
                    ).length;

                    const retained = categoryPlayers.filter(
                        p => p.status === "Retained"
                    ).length;

                    const unsold = categoryPlayers.filter(
                        p => p.status === "Unsold"
                    ).length;

                    return (

                        <div
                            key={role}
                            className="bg-slate-900 border border-slate-700 rounded-xl p-5"
                        >

                            <span className="text-4xl">

                                {roleIcons[role]}

                            </span>

                            <h3 className="text-xl font-bold mt-3">

                                {role}

                            </h3>

                            <h2 className="text-3xl font-bold mt-2">

                                {categoryPlayers.length}

                            </h2>

                            <p className="text-yellow-400 text-sm mt-2">

                                Base Price: {getBasePrice(role)}

                            </p>

                            <div className="space-y-3 mt-5">

                                <div className="flex justify-between text-blue-400">

                                    <span>Available</span>

                                    <span>{available}</span>

                                </div>

                                <div className="flex justify-between text-green-400">

                                    <span>Sold</span>

                                    <span>{sold}</span>

                                </div>

                                <div className="flex justify-between text-purple-400">

                                    <span>Retained</span>

                                    <span>{retained}</span>

                                </div>

                                <div className="flex justify-between text-red-400">

                                    <span>Unsold</span>

                                    <span>{unsold}</span>

                                </div>

                            </div>

                        </div>

                    );
                })}

            </div>

            {/* HIGHEST BID */}

            <div className="bg-slate-900 border border-yellow-400/30 rounded-xl p-6 mt-8">

                <h2 className="text-xl font-bold flex items-center gap-2">

                    <Trophy className="text-yellow-400" />

                    Highest Auction Bid

                </h2>

                {highestTransaction && highestPlayer ? (

                    <div className="flex flex-wrap justify-between items-center gap-5 mt-5">

                        <div>

                            <h3 className="text-3xl font-bold">

                                {highestPlayer.name}

                            </h3>

                            <p className="text-slate-400 mt-2">

                                {roleIcons[highestPlayer.role]}{" "}

                                {highestPlayer.role}

                            </p>

                            <p
                                className="font-bold mt-2"
                                style={{
                                    color: highestTeam?.color
                                }}
                            >

                                {highestTeam?.name}

                            </p>

                        </div>

                        <div>

                            <h2 className="text-4xl font-black text-yellow-400">

                                {format(highestTransaction.points)}

                            </h2>

                            <p className="text-slate-400">

                                Points

                            </p>

                        </div>

                    </div>

                ) : (

                    <p className="text-slate-400 mt-5">

                        No normal auction sales yet

                    </p>

                )}

            </div>

            {/* RECENT TRANSACTIONS */}

            <div className="bg-slate-900 border border-slate-700 rounded-xl p-6 mt-6">

                <div className="flex flex-wrap justify-between items-center gap-3">

                    <h2 className="text-xl font-bold flex items-center gap-2">

                        <Clock className="text-yellow-400" />

                        Recent Transactions

                    </h2>

                    <Link
                        to="/history"
                        className="text-yellow-400 flex items-center gap-2"
                    >

                        View Full History

                        <ArrowRight size={18} />

                    </Link>

                </div>

                <div className="overflow-x-auto mt-5">

                    <table className="w-full text-left">

                        <thead className="bg-slate-800">

                            <tr>

                                <th className="p-4">Player</th>
                                <th className="p-4">Category</th>
                                <th className="p-4">Team</th>
                                <th className="p-4">Type</th>
                                <th className="p-4">Points</th>

                            </tr>

                        </thead>

                        <tbody>

                            {recentTransactions.map(transaction => {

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
                                        className="border-b border-slate-800"
                                    >

                                        <td className="p-4 font-bold">

                                            {player?.name}

                                        </td>

                                        <td className="p-4">

                                            {roleIcons[player?.role]}{" "}

                                            {player?.role}

                                        </td>

                                        <td
                                            className="p-4 font-bold"
                                            style={{
                                                color: team?.color
                                            }}
                                        >

                                            {team?.name}

                                        </td>

                                        <td className="p-4">

                                            <span className={`font-bold ${
                                                retained
                                                    ? "text-purple-400"
                                                    : "text-green-400"
                                            }`}>

                                                {retained
                                                    ? transaction.points === 0
                                                        ? "Direct Retention"
                                                        : "Paid Retention"
                                                    : "Sold"}

                                            </span>

                                        </td>

                                        <td className="p-4 font-bold">

                                            {format(transaction.points)}

                                        </td>

                                    </tr>

                                );
                            })}

                            {recentTransactions.length === 0 && (

                                <tr>

                                    <td
                                        colSpan={5}
                                        className="text-center text-slate-400 p-10"
                                    >

                                        No transactions yet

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

export default Dashboard;