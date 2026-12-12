import { useState, useRef } from "react";

import { useAuction } from "../context/AuctionContext.jsx";

import {
    roles,
    roleIcons,
    normalizeData,
    MAX_RETENTIONS,
    getCategoryBasePrice,
    getMinimumBasePrice
} from "../utils/storage.js";

import {
    Settings as SettingsIcon,
    Save,
    Download,
    Upload,
    RotateCcw,
    Trash2,
    ShieldCheck
} from "lucide-react";

function validateData(data) {

    if (
        !data ||
        !data.settings ||
        !Array.isArray(data.teams) ||
        !Array.isArray(data.players) ||
        !Array.isArray(data.transactions)
    ) {
        throw new Error("Invalid backup structure");
    }

    const { settings, teams, players, transactions } = data;

    if (settings.season !== 9) {
        throw new Error("Only SPL Season 9 data is supported");
    }

    if (teams.length !== 4) {
        throw new Error("Exactly four teams are required");
    }

    if (
        !Number.isSafeInteger(settings.minSquadSize) ||
        !Number.isSafeInteger(settings.maxSquadSize) ||
        settings.minSquadSize < 1 ||
        settings.maxSquadSize < settings.minSquadSize
    ) {
        throw new Error("Invalid squad size settings");
    }

    for (const role of roles) {

        const price = settings.basePrices?.[role];

        if (!Number.isSafeInteger(price) || price < 1) {
            throw new Error(`Invalid base price for ${role}`);
        }
    }

    const teamIds = new Set();
    const teamNames = new Set();

    for (const team of teams) {

        if (
            !Number.isSafeInteger(team.id) ||
            teamIds.has(team.id)
        ) {
            throw new Error("Invalid or duplicate team ID");
        }

        teamIds.add(team.id);

        if (
            typeof team.name !== "string" ||
            !team.name.trim()
        ) {
            throw new Error("Team name is required");
        }

        const name = team.name.trim().toLowerCase();

        if (teamNames.has(name)) {
            throw new Error("Duplicate team names");
        }

        teamNames.add(name);

        if (
            !Number.isSafeInteger(team.budget) ||
            team.budget < 1
        ) {
            throw new Error(`Invalid budget for ${team.name}`);
        }

        if (!/^#[0-9a-fA-F]{6}$/.test(team.color)) {
            throw new Error(`Invalid color for ${team.name}`);
        }
    }

    const playerIds = new Set();

    for (const player of players) {

        if (
            typeof player.id !== "string" ||
            !player.id ||
            playerIds.has(player.id)
        ) {
            throw new Error("Invalid or duplicate player ID");
        }

        playerIds.add(player.id);

        if (
            typeof player.name !== "string" ||
            !player.name.trim()
        ) {
            throw new Error("Invalid player name");
        }

        if (
            typeof player.role !== "string" ||
            !player.role.trim()
        ) {
            throw new Error("Invalid player category");
        }

        if (
            ![
                "Available",
                "Sold",
                "Unsold",
                "Retained"
            ].includes(player.status)
        ) {
            throw new Error(
                `Invalid status for ${player.name}`
            );
        }
    }

    const transactionIds = new Set();
    const assignedPlayers = new Set();

    for (const transaction of transactions) {

        if (
            typeof transaction.id !== "string" ||
            !transaction.id ||
            transactionIds.has(transaction.id)
        ) {
            throw new Error("Invalid or duplicate transaction ID");
        }

        transactionIds.add(transaction.id);

        if (!teamIds.has(transaction.teamId)) {
            throw new Error("Transaction contains an invalid team");
        }

        if (!playerIds.has(transaction.playerId)) {
            throw new Error("Transaction contains an invalid player");
        }

        if (assignedPlayers.has(transaction.playerId)) {
            throw new Error("A player cannot be allocated twice");
        }

        assignedPlayers.add(transaction.playerId);

        const player = players.find(
            p => p.id === transaction.playerId
        );

        const type = transaction.type ?? "Sold";

        if (!["Sold", "Retained"].includes(type)) {
            throw new Error("Invalid transaction type");
        }

        if (
            !Number.isSafeInteger(transaction.points) ||
            transaction.points < 0
        ) {
            throw new Error("Invalid transaction points");
        }

        if (
            type === "Sold" &&
            transaction.points <
                getCategoryBasePrice(settings, player.role)
        ) {
            throw new Error(
                `${player.name} has points below the base price`
            );
        }

        if (player.status !== type) {
            throw new Error(
                `Transaction status mismatch for ${player.name}`
            );
        }

        if (
            typeof transaction.date !== "string" ||
            Number.isNaN(Date.parse(transaction.date))
        ) {
            throw new Error("Invalid transaction date");
        }
    }

    // Ensure every assigned player has a transaction.

    for (const player of players) {

        const assigned =
            player.status === "Sold" ||
            player.status === "Retained";

        if (assigned !== assignedPlayers.has(player.id)) {
            throw new Error(
                `Allocation mismatch for ${player.name}`
            );
        }
    }

    // Validate budgets, squads and retention limits.

    const minimumBasePrice = getMinimumBasePrice(settings);

    for (const team of teams) {

        const teamTransactions = transactions.filter(
            t => t.teamId === team.id
        );

        const retainedCount = teamTransactions.filter(
            t => t.type === "Retained"
        ).length;

        if (retainedCount > MAX_RETENTIONS) {
            throw new Error(
                `${team.name} exceeds the two-player retention limit`
            );
        }

        const squadSize = teamTransactions.length;

        if (squadSize > settings.maxSquadSize) {
            throw new Error(
                `${team.name} exceeds maximum squad size`
            );
        }

        const spent = teamTransactions.reduce(
            (sum, t) => sum + t.points,
            0
        );

        const remaining = team.budget - spent;

        if (remaining < 0) {
            throw new Error(
                `${team.name} has exceeded its budget`
            );
        }

        const requiredPlayers = Math.max(
            0,
            settings.minSquadSize - squadSize
        );

        const requiredPoints =
            requiredPlayers * minimumBasePrice;

        if (remaining < requiredPoints) {
            throw new Error(
                `${team.name} needs at least ${requiredPoints} ` +
                `remaining points to reach the minimum squad size`
            );
        }
    }

    return true;
}

function downloadFile(content, filename, type) {

    const blob = new Blob([content], { type });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = filename;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function escapeCSV(value) {

    let text = String(value ?? "");

    // Prevent spreadsheet formula execution.

    if (/^\s*[=+\-@]/.test(text)) {
        text = "'" + text;
    }

    return `"${text.replace(/"/g, '""')}"`;
}

function Settings() {

    const {
        data,
        updateData
    } = useAuction();

    const [teams, setTeams] = useState(
        data.teams.map(team => ({ ...team }))
    );

    const [minSquadSize, setMinSquadSize] = useState(
        data.settings.minSquadSize
    );

    const [maxSquadSize, setMaxSquadSize] = useState(
        data.settings.maxSquadSize
    );

    const [basePrices, setBasePrices] = useState({
        ...data.settings.basePrices
    });

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const fileInputRef = useRef(null);

    const soldCount = data.transactions.filter(
        t => t.type !== "Retained"
    ).length;

    const retainedCount = data.transactions.filter(
        t => t.type === "Retained"
    ).length;

    const priceLocked = soldCount > 0;

    function updateTeam(id, field, value) {

        setTeams(previous =>
            previous.map(team =>
                team.id === id
                    ? { ...team, [field]: value }
                    : team
            )
        );
    }

    function syncForm(newData) {

        setTeams(
            newData.teams.map(team => ({ ...team }))
        );

        setMinSquadSize(
            newData.settings.minSquadSize
        );

        setMaxSquadSize(
            newData.settings.maxSquadSize
        );

        setBasePrices({
            ...newData.settings.basePrices
        });
    }

    function handleSave(e) {

        e.preventDefault();

        setError("");
        setMessage("");

        try {

            const updatedBasePrices = Object.fromEntries(
                roles.map(role => [
                    role,
                    Number(basePrices[role])
                ])
            );

            if (priceLocked) {

                const changed = roles.some(
                    role =>
                        updatedBasePrices[role] !==
                        data.settings.basePrices[role]
                );

                if (changed) {
                    throw new Error(
                        "Base prices cannot change after normal auction sales"
                    );
                }
            }

            const updatedData = normalizeData({

                ...data,

                teams: teams.map(team => ({
                    ...team,
                    name: team.name.trim(),
                    budget: Number(team.budget)
                })),

                settings: {
                    ...data.settings,
                    minSquadSize: Number(minSquadSize),
                    maxSquadSize: Number(maxSquadSize),
                    basePrices: updatedBasePrices
                }
            });

            validateData(updatedData);

            updateData(updatedData);

            syncForm(updatedData);

            setMessage("Settings saved successfully");

        } catch (err) {

            setError(err.message);
        }
    }

    // BACKUP

    function handleBackup() {

        const timestamp = new Date()
            .toISOString()
            .replace(/[:.]/g, "-");

        downloadFile(
            JSON.stringify(normalizeData(data), null, 2),
            `SPL9_Backup_${timestamp}.json`,
            "application/json"
        );

        setError("");
        setMessage("Backup downloaded successfully");
    }

    // RESTORE

    async function handleRestore(e) {

        const file = e.target.files?.[0];

        if (!file) return;

        setMessage("");
        setError("");

        try {

            const text = await file.text();

            const parsed = JSON.parse(text);

            if (
                !parsed?.settings ||
                !Array.isArray(parsed.transactions)
            ) {
                throw new Error("Invalid backup file");
            }

            const restoredData = normalizeData(parsed);

            validateData(restoredData);

            const confirmed = window.confirm(

                `Restore this backup?\n\n` +

                `Registered Players: ${restoredData.players.length}\n` +

                `Sold Players: ${
                    restoredData.transactions.filter(
                        t => t.type !== "Retained"
                    ).length
                }\n` +

                `Retained Players: ${
                    restoredData.transactions.filter(
                        t => t.type === "Retained"
                    ).length
                }\n\n` +

                `This will replace the current application data.`

            );

            if (!confirmed) return;

            updateData(restoredData);

            syncForm(restoredData);

            setMessage("Backup restored successfully");

        } catch (err) {

            setError(`Restore failed: ${err.message}`);

        } finally {

            e.target.value = "";
        }
    }

    // CSV EXPORT

    function handleCSVExport() {

        const rows = [

            [
                "S.No",
                "Player Name",
                "Category",
                "Status",
                "Team",
                "Allocation Type",
                "Points",
                "Date"
            ],

            ...data.players.map((player, index) => {

                const transaction = data.transactions.find(
                    t => t.playerId === player.id
                );

                const team = data.teams.find(
                    t => t.id === transaction?.teamId
                );

                let allocationType = "";

                if (transaction) {

                    allocationType =
                        transaction.type === "Retained"
                            ? transaction.points === 0
                                ? "Direct Retention"
                                : "Paid Retention"
                            : "Auction Sale";
                }

                return [

                    index + 1,
                    player.name,
                    player.role,
                    player.status,
                    team?.name ?? "",
                    allocationType,
                    transaction?.points ?? "",
                    transaction
                        ? new Date(transaction.date)
                            .toLocaleString("en-IN")
                        : ""
                ];
            })
        ];

        const csv = rows
            .map(row => row.map(escapeCSV).join(","))
            .join("\r\n");

        downloadFile(
            "\uFEFF" + csv,
            "SPL9_Auction_Results.csv",
            "text/csv;charset=utf-8"
        );

        setError("");
        setMessage("Auction results exported successfully");
    }

    // RESET AUCTION WITHOUT DELETING PLAYERS

    function handleResetAuction() {

        const confirmed = window.confirm(

            "Reset the entire auction?\n\n" +

            "All sales and retentions will be removed.\n" +

            "All team budgets will be restored.\n" +

            "All registered players will become available.\n\n" +

            "Registered players will NOT be deleted."

        );

        if (!confirmed) return;

        const updatedData = {

            ...data,

            players: data.players.map(player => ({
                ...player,
                status: "Available"
            })),

            transactions: []
        };

        updateData(updatedData);

        syncForm(updatedData);

        setError("");
        setMessage("Auction reset successfully. Players preserved.");
    }

    // CLEAR ALL REGISTERED PLAYERS

    function handleClearPlayers() {

        const confirmation = window.prompt(

            "WARNING: This will delete ALL registered players, " +

            "sales and retentions.\n\n" +

            "Type DELETE to confirm."

        );

        if (confirmation !== "DELETE") return;

        const updatedData = {

            ...data,

            players: [],

            transactions: []
        };

        updateData(updatedData);

        syncForm(updatedData);

        setError("");
        setMessage("All players and transactions deleted");
    }

    const inputClass =
        "w-full bg-slate-800 border border-slate-700 " +
        "rounded-lg p-3 disabled:opacity-50";

    const sectionClass =
        "bg-slate-900 border border-slate-700 rounded-xl p-6";

    return (

        <div className="p-6 max-w-[1400px] mx-auto">

            <h1 className="text-3xl font-bold flex items-center gap-3">

                <SettingsIcon className="text-yellow-400" />

                Auction Settings

            </h1>

            <p className="text-slate-400 mt-2">

                Configure teams, budgets, auction rules and backups

            </p>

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

            {/* Retention Rules */}

            <div className="bg-purple-500/10 border border-purple-500/40 rounded-xl p-6 mt-6">

                <h2 className="text-xl font-bold text-purple-400 flex items-center gap-2">

                    <ShieldCheck />

                    Retention Rules

                </h2>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-5">

                    {[
                        ["Maximum Per Team", 2],
                        ["League Retention Limit", 8],
                        ["Players Retained", retainedCount],
                        ["Direct Retention Cost", 0]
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

                <p className="text-purple-300 mt-4">

                    Paid retention accepts positive whole-number
                    points below the category base price.
                    Direct retention costs zero points.

                </p>

            </div>

            <form
                onSubmit={handleSave}
                className="space-y-6 mt-6"
            >

                {/* Team Settings */}

                <div className={sectionClass}>

                    <h2 className="text-xl font-bold mb-5">

                        Team Settings

                    </h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

                        {teams.map(team => (

                            <div
                                key={team.id}
                                className="bg-slate-800 rounded-xl p-5 space-y-4"
                                style={{
                                    borderTop: `4px solid ${team.color}`
                                }}
                            >

                                <h3 className="font-bold text-lg">

                                    Team {team.id}

                                </h3>

                                <div>

                                    <label className="block mb-2">

                                        Team Name

                                    </label>

                                    <input
                                        value={team.name}
                                        onChange={e =>
                                            updateTeam(
                                                team.id,
                                                "name",
                                                e.target.value
                                            )
                                        }
                                        required
                                        className={inputClass}
                                    />

                                </div>

                                <div>

                                    <label className="block mb-2">

                                        Initial Budget

                                    </label>

                                    <input
                                        type="number"
                                        min="1"
                                        step="1"
                                        value={team.budget}
                                        onChange={e =>
                                            updateTeam(
                                                team.id,
                                                "budget",
                                                e.target.value
                                            )
                                        }
                                        required
                                        className={inputClass}
                                    />

                                </div>

                                <div>

                                    <label className="block mb-2">

                                        Team Color

                                    </label>

                                    <div className="flex items-center gap-3">

                                        <input
                                            type="color"
                                            value={team.color}
                                            onChange={e =>
                                                updateTeam(
                                                    team.id,
                                                    "color",
                                                    e.target.value
                                                )
                                            }
                                            className="w-16 h-12 cursor-pointer bg-transparent"
                                        />

                                        <span>

                                            {team.color}

                                        </span>

                                    </div>

                                </div>

                            </div>

                        ))}

                    </div>

                </div>

                {/* Squad Rules */}

                <div className={sectionClass}>

                    <h2 className="text-xl font-bold mb-5">

                        Squad Rules

                    </h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

                        <div>

                            <label className="block mb-2">

                                Minimum Squad Size

                            </label>

                            <input
                                type="number"
                                min="1"
                                step="1"
                                value={minSquadSize}
                                onChange={e =>
                                    setMinSquadSize(e.target.value)
                                }
                                required
                                className={inputClass}
                            />

                        </div>

                        <div>

                            <label className="block mb-2">

                                Maximum Squad Size

                            </label>

                            <input
                                type="number"
                                min="1"
                                step="1"
                                value={maxSquadSize}
                                onChange={e =>
                                    setMaxSquadSize(e.target.value)
                                }
                                required
                                className={inputClass}
                            />

                        </div>

                    </div>

                    <p className="text-slate-400 text-sm mt-4">

                        Both sold and retained players count towards
                        the squad size.

                    </p>

                </div>

                {/* Category Base Prices */}

                <div className={sectionClass}>

                    <h2 className="text-xl font-bold mb-5">

                        Category Base Prices

                    </h2>

                    {priceLocked && (

                        <div className="bg-yellow-500/10 border border-yellow-500 rounded-lg p-4 text-yellow-400 mb-5">

                            Base prices are locked because normal
                            auction sales have started.

                        </div>

                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">

                        {roles.map(role => (

                            <div
                                key={role}
                                className="bg-slate-800 rounded-xl p-4"
                            >

                                <span className="text-3xl">

                                    {roleIcons[role]}

                                </span>

                                <label className="block font-bold mt-3 mb-3">

                                    {role}

                                </label>

                                <input
                                    type="number"
                                    min="1"
                                    step="1"
                                    value={basePrices[role]}
                                    disabled={priceLocked}
                                    onChange={e =>
                                        setBasePrices(previous => ({
                                            ...previous,
                                            [role]: e.target.value
                                        }))
                                    }
                                    required
                                    className={inputClass}
                                />

                            </div>

                        ))}

                    </div>

                    <p className="text-slate-400 text-sm mt-4">

                        Category base prices apply only to normal
                        auction sales, not player retentions.

                    </p>

                </div>

                <button
                    type="submit"
                    className="bg-yellow-400 hover:bg-yellow-500 text-black font-bold px-6 py-4 rounded-xl flex items-center gap-2"
                >

                    <Save size={20} />

                    Save Settings

                </button>

            </form>

            {/* Backup and Export */}

            <div className={`${sectionClass} mt-8`}>

                <h2 className="text-xl font-bold mb-5">

                    Backup and Export

                </h2>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

                    <button
                        onClick={handleBackup}
                        className="bg-green-600 hover:bg-green-700 rounded-xl p-4 font-bold flex items-center justify-center gap-2"
                    >

                        <Download size={20} />

                        Download JSON Backup

                    </button>

                    <button
                        onClick={() => fileInputRef.current?.click()}
                        className="bg-blue-600 hover:bg-blue-700 rounded-xl p-4 font-bold flex items-center justify-center gap-2"
                    >

                        <Upload size={20} />

                        Restore Backup

                    </button>

                    <button
                        onClick={handleCSVExport}
                        className="bg-purple-600 hover:bg-purple-700 rounded-xl p-4 font-bold flex items-center justify-center gap-2"
                    >

                        <Download size={20} />

                        Export Results CSV

                    </button>

                </div>

                <input
                    type="file"
                    accept=".json,application/json"
                    ref={fileInputRef}
                    onChange={handleRestore}
                    className="hidden"
                />

                <p className="text-slate-400 text-sm mt-4">

                    Backups include registered players, teams,
                    budgets, settings, auction sales and retentions.

                </p>

            </div>

            {/* Danger Zone */}

            <div className="bg-red-500/5 border border-red-500/50 rounded-xl p-6 mt-8">

                <h2 className="text-xl font-bold text-red-400">

                    Danger Zone

                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-5">

                    <div className="bg-slate-900 rounded-xl p-5">

                        <h3 className="font-bold">

                            Reset Auction

                        </h3>

                        <p className="text-slate-400 text-sm mt-2">

                            Removes sales and retentions while
                            preserving registered players.

                        </p>

                        <button
                            onClick={handleResetAuction}
                            className="bg-orange-600 hover:bg-orange-700 rounded-lg p-3 font-bold flex items-center gap-2 mt-4"
                        >

                            <RotateCcw size={18} />

                            Reset Auction

                        </button>

                    </div>

                    <div className="bg-slate-900 rounded-xl p-5">

                        <h3 className="font-bold">

                            Clear All Players

                        </h3>

                        <p className="text-slate-400 text-sm mt-2">

                            Permanently removes all players,
                            sales and retentions.

                        </p>

                        <button
                            onClick={handleClearPlayers}
                            className="bg-red-600 hover:bg-red-700 rounded-lg p-3 font-bold flex items-center gap-2 mt-4"
                        >

                            <Trash2 size={18} />

                            Clear All Players

                        </button>

                    </div>

                </div>

            </div>

        </div>
    );
}

export default Settings;