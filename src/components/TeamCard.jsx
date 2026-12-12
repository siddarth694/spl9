import { Link } from "react-router-dom";

import { useAuction } from "../context/AuctionContext.jsx";

import { MAX_RETENTIONS } from "../utils/storage.js";

import {
    Shield,
    Users,
    Wallet,
    ShieldCheck,
    ArrowRight
} from "lucide-react";

function TeamCard({ team }) {

    const {
        data,
        getTeamPlayers,
        getSpentPoints,
        getRemainingPoints,
        getMaxBid,
        getRetainedCount,
        getRetentionSlots
    } = useAuction();

    const squad = getTeamPlayers(team.id);

    const squadSize = squad.length;

    const spent = getSpentPoints(team.id);

    const remaining = getRemainingPoints(team.id);

    const maxBid = getMaxBid(team.id);

    const retainedCount = getRetainedCount(team.id);

    const retentionSlots = getRetentionSlots(team.id);

    const purchasedCount = squadSize - retainedCount;

    const retentionSpent = squad
        .filter(p => p.type === "Retained")
        .reduce((sum, p) => sum + p.soldPoints, 0);

    const auctionSpent = spent - retentionSpent;

    const minSquadSize = data.settings.minSquadSize;

    const maxSquadSize = data.settings.maxSquadSize;

    const availableSlots = Math.max(
        0,
        maxSquadSize - squadSize
    );

    const minimumRequired = Math.max(
        0,
        minSquadSize - squadSize
    );

    const budgetPercentage = Math.min(
        100,
        (spent / team.budget) * 100
    );

    const format = value =>
        value.toLocaleString("en-IN");

    return (

        <div
            className="bg-slate-900 border border-slate-700 rounded-xl overflow-hidden shadow-lg"
            style={{
                borderTop: `5px solid ${team.color}`
            }}
        >

            {/* TEAM HEADER */}

            <div className="p-5 flex items-center gap-3">

                <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center"
                    style={{
                        backgroundColor: team.color
                    }}
                >

                    <Shield size={26} />

                </div>

                <div>

                    <h2 className="text-xl font-bold">

                        {team.name}

                    </h2>

                    <p className="text-slate-400 text-sm">

                        SPL Season 9

                    </p>

                </div>

            </div>

            <div className="px-5 pb-5">

                {/* REMAINING BUDGET */}

                <div className="bg-slate-800 rounded-xl p-4">

                    <p className="text-slate-400 text-sm flex items-center gap-2">

                        <Wallet size={17} />

                        Remaining Points

                    </p>

                    <h2 className="text-4xl font-bold text-green-400 mt-2">

                        {format(remaining)}

                    </h2>

                    <p className="text-slate-400 text-sm mt-2">

                        Initial Budget: {format(team.budget)}

                    </p>

                    <div className="h-2 bg-slate-700 rounded-full overflow-hidden mt-4">

                        <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                                width: `${budgetPercentage}%`,
                                backgroundColor: team.color
                            }}
                        />

                    </div>

                </div>

                {/* EXPENSE DETAILS */}

                <div className="space-y-3 mt-5">

                    <div className="flex justify-between">

                        <span className="text-slate-400">

                            Auction Spent

                        </span>

                        <span className="font-bold text-green-400">

                            {format(auctionSpent)}

                        </span>

                    </div>

                    <div className="flex justify-between">

                        <span className="text-slate-400">

                            Retention Spent

                        </span>

                        <span className="font-bold text-purple-400">

                            {format(retentionSpent)}

                        </span>

                    </div>

                    <div className="flex justify-between border-t border-slate-700 pt-3">

                        <span className="text-slate-400">

                            Total Spent

                        </span>

                        <span className="font-bold text-red-400">

                            {format(spent)}

                        </span>

                    </div>

                </div>

                {/* SQUAD DETAILS */}

                <div className="bg-slate-800 rounded-xl p-4 mt-5">

                    <div className="flex justify-between items-center">

                        <span className="flex items-center gap-2 text-slate-300">

                            <Users size={18} />

                            Squad Strength

                        </span>

                        <span className="font-bold text-blue-400">

                            {squadSize}/{maxSquadSize}

                        </span>

                    </div>

                    <div className="h-3 bg-slate-700 rounded-full overflow-hidden flex mt-4">

                        <div
                            className="bg-purple-500 h-full"
                            style={{
                                width: `${
                                    retainedCount /
                                    maxSquadSize * 100
                                }%`
                            }}
                        />

                        <div
                            className="bg-blue-500 h-full"
                            style={{
                                width: `${
                                    purchasedCount /
                                    maxSquadSize * 100
                                }%`
                            }}
                        />

                    </div>

                    <div className="space-y-3 mt-4">

                        <div className="flex justify-between">

                            <span className="text-purple-400">

                                Retained

                            </span>

                            <span className="font-bold text-purple-400">

                                {retainedCount}

                            </span>

                        </div>

                        <div className="flex justify-between">

                            <span className="text-blue-400">

                                Purchased

                            </span>

                            <span className="font-bold text-blue-400">

                                {purchasedCount}

                            </span>

                        </div>

                        <div className="flex justify-between">

                            <span className="text-slate-400">

                                Available Slots

                            </span>

                            <span className="font-bold">

                                {availableSlots}

                            </span>

                        </div>

                        <div className="flex justify-between">

                            <span className="text-slate-400">

                                Minimum Required

                            </span>

                            <span className="font-bold text-yellow-400">

                                {minimumRequired}

                            </span>

                        </div>

                    </div>

                </div>

                {/* RETENTION DETAILS */}

                <div className="bg-purple-500/5 border border-purple-500/30 rounded-xl p-4 mt-4">

                    <div className="flex justify-between items-center">

                        <span className="text-purple-400 flex items-center gap-2">

                            <ShieldCheck size={18} />

                            Retentions

                        </span>

                        <span className="font-bold text-purple-400">

                            {retainedCount}/{MAX_RETENTIONS}

                        </span>

                    </div>

                    <div className="flex gap-2 mt-3">

                        {Array.from(
                            { length: MAX_RETENTIONS },
                            (_, index) => (

                                <div
                                    key={index}
                                    className={`h-2 flex-1 rounded-full ${
                                        index < retainedCount
                                            ? "bg-purple-500"
                                            : "bg-slate-700"
                                    }`}
                                />

                            )
                        )}

                    </div>

                    <p className={`text-sm mt-3 ${
                        retentionSlots === 0
                            ? "text-red-400"
                            : "text-green-400"
                    }`}>

                        {retentionSlots === 0
                            ? "Retention limit reached"
                            : `${retentionSlots} retention slots left`}

                    </p>

                </div>

                {/* MAXIMUM BID */}

                <div className="bg-yellow-400/10 border border-yellow-400/30 rounded-xl p-4 mt-4">

                    <p className="text-yellow-400 text-sm">

                        Maximum Next Bid

                    </p>

                    <h2 className="text-3xl font-bold text-yellow-400 mt-1">

                        {format(maxBid)}

                    </h2>

                    {squadSize >= maxSquadSize && (

                        <p className="text-red-400 text-sm mt-2">

                            Squad is full

                        </p>

                    )}

                </div>

                {/* VIEW SQUAD */}

                <Link
                    to={`/teams?team=${team.id}`}
                    className="flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 rounded-xl p-3 font-bold mt-5 transition-colors"
                >

                    View Team Squad

                    <ArrowRight size={18} />

                </Link>

            </div>

        </div>

    );
}

export default TeamCard;