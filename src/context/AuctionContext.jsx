import {
    createContext,
    useContext,
    useState
} from "react";

import {
    loadData,
    saveData,
    normalizeData,
    roles,
    MAX_RETENTIONS,
    getCategoryBasePrice,
    getMinimumBasePrice
} from "../utils/storage.js";

const AuctionContext = createContext(null);

export function AuctionProvider({ children }) {

    const [data, setData] = useState(() => loadData());

    // UPDATE AND SAVE DATA

    function updateData(newData) {

        const normalizedData = normalizeData(newData);

        saveData(normalizedData);

        setData(normalizedData);
    }

    // CATEGORY BASE PRICE

    function getBasePrice(role) {

        return getCategoryBasePrice(
            data.settings,
            role
        );
    }

    // LOWEST CATEGORY BASE PRICE

    function getLowestBasePrice() {

        return getMinimumBasePrice(data.settings);
    }

    // ADD PLAYER

    function addPlayer(name, role) {

        if (!name || !name.trim()) {

            throw new Error("Enter player name");
        }

        if (!roles.includes(role)) {

            throw new Error("Select a valid player category");
        }

        const newPlayer = {

            id: crypto.randomUUID(),

            name: name.trim(),

            role,

            status: "Available"
        };

        updateData({

            ...data,

            players: [
                ...data.players,
                newPlayer
            ]
        });
    }

    // EDIT PLAYER

    function editPlayer(playerId, updatedPlayer) {

        const player = data.players.find(
            p => p.id === playerId
        );

        if (!player) {

            throw new Error("Player not found");
        }

        const name = updatedPlayer.name?.trim();

        const role = updatedPlayer.role;

        if (!name) {

            throw new Error("Enter player name");
        }

        if (!roles.includes(role)) {

            throw new Error("Select a valid player category");
        }

        const transaction = data.transactions.find(
            t => t.playerId === playerId
        );

        // Normal auction purchases must satisfy
        // the category base price.

        if (
            transaction &&
            transaction.type !== "Retained" &&
            role !== player.role &&
            transaction.points < getBasePrice(role)
        ) {

            throw new Error(
                "Sold points are below the new category base price"
            );
        }

        // Retentions can be below category base price.

        updateData({

            ...data,

            players: data.players.map(p =>

                p.id === playerId

                    ? {
                        ...p,
                        name,
                        role
                    }

                    : p
            )
        });
    }

    // DELETE PLAYER

    function deletePlayer(playerId) {

        const player = data.players.find(
            p => p.id === playerId
        );

        if (!player) {

            throw new Error("Player not found");
        }

        const transaction = data.transactions.find(
            t => t.playerId === playerId
        );

        if (
            player.status === "Sold" ||
            player.status === "Retained" ||
            transaction
        ) {

            throw new Error(
                "Undo the sale or retention before deleting this player"
            );
        }

        updateData({

            ...data,

            players: data.players.filter(
                p => p.id !== playerId
            )
        });
    }

    // GET TEAM PLAYERS

    function getTeamPlayers(teamId) {

        teamId = Number(teamId);

        return data.transactions

            .filter(t => t.teamId === teamId)

            .map(transaction => {

                const player = data.players.find(
                    p => p.id === transaction.playerId
                );

                if (!player) {

                    return null;
                }

                return {

                    ...player,

                    soldPoints: transaction.points,

                    transactionId: transaction.id,

                    type: transaction.type ?? "Sold"
                };
            })

            .filter(Boolean);
    }

    // GET TOTAL SPENT POINTS

    function getSpentPoints(teamId) {

        teamId = Number(teamId);

        return data.transactions

            .filter(t => t.teamId === teamId)

            .reduce(
                (sum, transaction) =>
                    sum + transaction.points,
                0
            );
    }

    // GET REMAINING POINTS

    function getRemainingPoints(teamId) {

        teamId = Number(teamId);

        const team = data.teams.find(
            t => t.id === teamId
        );

        if (!team) {

            return 0;
        }

        return team.budget - getSpentPoints(teamId);
    }

    // GET RETAINED PLAYER COUNT

    function getRetainedCount(teamId) {

        teamId = Number(teamId);

        return data.transactions.filter(

            t =>
                t.teamId === teamId &&
                t.type === "Retained"

        ).length;
    }

    // GET REMAINING RETENTION SLOTS

    function getRetentionSlots(teamId) {

        return Math.max(

            0,

            MAX_RETENTIONS - getRetainedCount(teamId)
        );
    }

    // MINIMUM REQUIRED PLAYERS

    function getMinimumRequiredPlayers(teamId) {

        const squadSize =
            getTeamPlayers(teamId).length;

        return Math.max(

            0,

            data.settings.minSquadSize - squadSize
        );
    }

    // AVAILABLE SQUAD SLOTS

    function getAvailableSlots(teamId) {

        const squadSize =
            getTeamPlayers(teamId).length;

        return Math.max(

            0,

            data.settings.maxSquadSize - squadSize
        );
    }

    // MINIMUM RESERVED POINTS

    function getReservedPoints(teamId) {

        return (

            getMinimumRequiredPlayers(teamId) *

            getLowestBasePrice()
        );
    }

    // VALIDATE MINIMUM SQUAD BUDGET RESERVE

    function validateTeamReserve(teamId, transactions) {

        const team = data.teams.find(
            t => t.id === Number(teamId)
        );

        if (!team) {

            throw new Error("Team not found");
        }

        const teamTransactions = transactions.filter(
            t => t.teamId === team.id
        );

        const spent = teamTransactions.reduce(
            (sum, t) => sum + t.points,
            0
        );

        const remaining = team.budget - spent;

        const squadSize = teamTransactions.length;

        const requiredPlayers = Math.max(

            0,

            data.settings.minSquadSize - squadSize
        );

        const requiredPoints =

            requiredPlayers * getLowestBasePrice();

        if (remaining < 0) {

            throw new Error(
                `${team.name} does not have sufficient points`
            );
        }

        if (remaining < requiredPoints) {

            throw new Error(

                `${team.name} needs ${requiredPoints} points ` +

                `to complete its minimum squad but would ` +

                `have only ${remaining} points`
            );
        }
    }

    // MAXIMUM NEXT BID

    function getMaxBid(teamId) {

        teamId = Number(teamId);

        const team = data.teams.find(
            t => t.id === teamId
        );

        if (!team) {

            return 0;
        }

        const squadSize =
            getTeamPlayers(teamId).length;

        if (
            squadSize >= data.settings.maxSquadSize
        ) {

            return 0;
        }

        const remaining =
            getRemainingPoints(teamId);

        // Reserve enough points for the remaining
        // mandatory players after this purchase.

        const requiredAfterPurchase = Math.max(

            0,

            data.settings.minSquadSize -
            squadSize -
            1
        );

        const reservedPoints =

            requiredAfterPurchase *
            getLowestBasePrice();

        return Math.max(

            0,

            remaining - reservedPoints
        );
    }

    // CHECK WHETHER PLAYER CAN BE PURCHASED

    function canBuyPlayer(teamId, playerId) {

        teamId = Number(teamId);

        const team = data.teams.find(
            t => t.id === teamId
        );

        const player = data.players.find(
            p => p.id === playerId
        );

        if (!team || !player) {

            return false;
        }

        if (player.status !== "Available") {

            return false;
        }

        if (!roles.includes(player.role)) {

            return false;
        }

        const alreadyAssigned = data.transactions.some(
            t => t.playerId === playerId
        );

        if (alreadyAssigned) {

            return false;
        }

        if (getAvailableSlots(teamId) === 0) {

            return false;
        }

        const basePrice = getBasePrice(player.role);

        return getMaxBid(teamId) >= basePrice;
    }

    // CHECK WHETHER PLAYER CAN BE RETAINED

    function canRetainPlayer(teamId, playerId) {

        teamId = Number(teamId);

        const team = data.teams.find(
            t => t.id === teamId
        );

        const player = data.players.find(
            p => p.id === playerId
        );

        if (!team || !player) {

            return false;
        }

        if (player.status !== "Available") {

            return false;
        }

        if (!roles.includes(player.role)) {

            return false;
        }

        const alreadyAssigned = data.transactions.some(
            t => t.playerId === playerId
        );

        if (alreadyAssigned) {

            return false;
        }

        if (getRetentionSlots(teamId) === 0) {

            return false;
        }

        if (getAvailableSlots(teamId) === 0) {

            return false;
        }

        const squadSize =
            getTeamPlayers(teamId).length;

        const requiredAfterRetention = Math.max(

            0,

            data.settings.minSquadSize -
            squadSize -
            1
        );

        const reservedPoints =

            requiredAfterRetention *
            getLowestBasePrice();

        return (

            getRemainingPoints(teamId) >=
            reservedPoints
        );
    }

    // COMMON ALLOCATION VALIDATION

    function validateAssignment(
        playerId,
        teamId,
        points,
        type
    ) {

        const player = data.players.find(
            p => p.id === playerId
        );

        const team = data.teams.find(
            t => t.id === teamId
        );

        if (!player) {

            throw new Error("Player not found");
        }

        if (!team) {

            throw new Error("Team not found");
        }

        if (player.status !== "Available") {

            throw new Error(
                "Player is not available for allocation"
            );
        }

        if (
            data.transactions.some(
                t => t.playerId === playerId
            )
        ) {

            throw new Error(
                "Player is already allocated to a team"
            );
        }

        if (!roles.includes(player.role)) {

            throw new Error(
                "Update the player to a valid category first"
            );
        }

        if (
            type !== "Sold" &&
            type !== "Retained"
        ) {

            throw new Error("Invalid allocation type");
        }

        if (
            !Number.isSafeInteger(points) ||
            points < 0
        ) {

            throw new Error(
                "Points must be a non-negative whole number"
            );
        }

        const squadSize =
            getTeamPlayers(teamId).length;

        if (
            squadSize >= data.settings.maxSquadSize
        ) {

            throw new Error(

                `${team.name} has reached the maximum ` +

                `squad size of ${data.settings.maxSquadSize}`
            );
        }

        // RETENTION VALIDATION

        if (type === "Retained") {

            const retainedCount =
                getRetainedCount(teamId);

            if (retainedCount >= MAX_RETENTIONS) {

                throw new Error(

                    `${team.name} can retain only ` +

                    `${MAX_RETENTIONS} players`
                );
            }
        }

        // NORMAL SALE VALIDATION

        if (type === "Sold") {

            const basePrice =
                getBasePrice(player.role);

            if (points < basePrice) {

                throw new Error(

                    `Minimum base price for ` +

                    `${player.role} is ${basePrice} points`
                );
            }
        }

        // BUDGET VALIDATION

        const remaining =
            getRemainingPoints(teamId);

        if (points > remaining) {

            throw new Error(

                `${team.name} has only ` +

                `${remaining} remaining points`
            );
        }

        // MINIMUM SQUAD RESERVE VALIDATION

        const maxBid = getMaxBid(teamId);

        if (points > maxBid) {

            throw new Error(

                `Maximum allowed points for ` +

                `${team.name} is ${maxBid}`
            );
        }

        return {
            player,
            team
        };
    }

    // COMMON PLAYER ALLOCATION

    function assignPlayer(
        playerId,
        teamId,
        points,
        type
    ) {

        if (
            points === "" ||
            points === null ||
            points === undefined ||
            (
                typeof points === "string" &&
                !points.trim()
            )
        ) {

            throw new Error("Enter allocation points");
        }

        teamId = Number(teamId);

        points = Number(points);

        validateAssignment(

            playerId,

            teamId,

            points,

            type
        );

        const transaction = {

            id: crypto.randomUUID(),

            playerId,

            teamId,

            points,

            type,

            date: new Date().toISOString()
        };

        const updatedTransactions = [

            ...data.transactions,

            transaction
        ];

        // Protect minimum squad reserve,
        // including zero-point direct retentions.

        validateTeamReserve(

            teamId,

            updatedTransactions
        );

        updateData({

            ...data,

            transactions: updatedTransactions,

            players: data.players.map(player =>

                player.id === playerId

                    ? {
                        ...player,
                        status: type
                    }

                    : player
            )
        });

        return transaction;
    }

    // NORMAL AUCTION SALE

    function sellPlayer(playerId, teamId, points) {

        return assignPlayer(

            playerId,

            teamId,

            points,

            "Sold"
        );
    }

    // RETAIN PLAYER
    // 0 points = Direct Retention
    // Above 0 points = Paid Retention

    function retainPlayer(
        playerId,
        teamId,
        points = 0
    ) {

        return assignPlayer(

            playerId,

            teamId,

            points,

            "Retained"
        );
    }

    // EDIT SALE OR RETENTION

    function editSale(
        transactionId,
        newTeamId,
        newPoints
    ) {

        if (
            newPoints === "" ||
            newPoints === null ||
            newPoints === undefined ||
            (
                typeof newPoints === "string" &&
                !newPoints.trim()
            )
        ) {

            throw new Error("Enter valid points");
        }

        newTeamId = Number(newTeamId);

        newPoints = Number(newPoints);

        const transaction = data.transactions.find(
            t => t.id === transactionId
        );

        if (!transaction) {

            throw new Error("Transaction not found");
        }

        const player = data.players.find(
            p => p.id === transaction.playerId
        );

        if (!player) {

            throw new Error("Player not found");
        }

        const newTeam = data.teams.find(
            t => t.id === newTeamId
        );

        if (!newTeam) {

            throw new Error("Team not found");
        }

        if (
            !Number.isSafeInteger(newPoints) ||
            newPoints < 0
        ) {

            throw new Error(
                "Points must be a non-negative whole number"
            );
        }

        const type = transaction.type ?? "Sold";

        const isRetained = type === "Retained";

        // Base price applies only to normal sales.

        if (!isRetained) {

            const basePrice =
                getBasePrice(player.role);

            if (newPoints < basePrice) {

                throw new Error(

                    `Minimum base price is ` +

                    `${basePrice} points`
                );
            }
        }

        // Temporarily exclude the current transaction.

        const otherTransactions =
            data.transactions.filter(

                t => t.id !== transactionId
            );

        const newTeamTransactions =
            otherTransactions.filter(

                t => t.teamId === newTeamId
            );

        const newSquadSize =
            newTeamTransactions.length + 1;

        // MAXIMUM SQUAD SIZE

        if (
            newSquadSize >
            data.settings.maxSquadSize
        ) {

            throw new Error(

                `${newTeam.name} has reached its ` +

                `maximum squad size`
            );
        }

        // MAXIMUM RETENTION LIMIT

        if (isRetained) {

            const retainedCount =
                newTeamTransactions.filter(

                    t => t.type === "Retained"

                ).length;

            if (retainedCount >= MAX_RETENTIONS) {

                throw new Error(

                    `${newTeam.name} already has ` +

                    `${MAX_RETENTIONS} retained players`
                );
            }
        }

        // UPDATED TRANSACTION

        const updatedTransactions =
            data.transactions.map(transaction =>

                transaction.id === transactionId

                    ? {

                        ...transaction,

                        teamId: newTeamId,

                        points: newPoints,

                        type
                    }

                    : transaction
            );

        // Validate receiving team's budget and reserve.

        validateTeamReserve(

            newTeamId,

            updatedTransactions
        );

        // If the player is transferred, protect
        // the original team's minimum squad reserve.

        if (transaction.teamId !== newTeamId) {

            validateTeamReserve(

                transaction.teamId,

                updatedTransactions
            );
        }

        // Save only after all validations pass.

        updateData({

            ...data,

            transactions: updatedTransactions
        });
    }

    // UNDO SALE OR RETENTION
    // FINAL SAFETY CORRECTION INCLUDED

    function undoSale(transactionId) {

        const transaction = data.transactions.find(
            t => t.id === transactionId
        );

        if (!transaction) {

            throw new Error("Transaction not found");
        }

        const team = data.teams.find(
            t => t.id === transaction.teamId
        );

        if (!team) {

            throw new Error("Team not found");
        }

        const remainingTransactions =
            data.transactions.filter(

                t => t.id !== transactionId
            );

        // Protect the team's remaining budget
        // after removing the player.

        validateTeamReserve(

            team.id,

            remainingTransactions
        );

        // Removing the transaction automatically
        // refunds the allocated points.

        updateData({

            ...data,

            transactions: remainingTransactions,

            players: data.players.map(player =>

                player.id === transaction.playerId

                    ? {

                        ...player,

                        status: "Available"
                    }

                    : player
            )
        });
    }

    // MARK PLAYER UNSOLD

    function markUnsold(playerId) {

        const player = data.players.find(
            p => p.id === playerId
        );

        if (!player) {

            throw new Error("Player not found");
        }

        if (player.status !== "Available") {

            throw new Error(

                "Only available players can be marked unsold"
            );
        }

        if (
            data.transactions.some(
                t => t.playerId === playerId
            )
        ) {

            throw new Error(
                "Player is already allocated"
            );
        }

        updateData({

            ...data,

            players: data.players.map(player =>

                player.id === playerId

                    ? {

                        ...player,

                        status: "Unsold"
                    }

                    : player
            )
        });
    }

    // MAKE INDIVIDUAL UNSOLD PLAYER AVAILABLE

    function makeAvailable(playerId) {

        const player = data.players.find(
            p => p.id === playerId
        );

        if (!player) {

            throw new Error("Player not found");
        }

        if (player.status !== "Unsold") {

            throw new Error(

                "Only unsold players can be re-auctioned"
            );
        }

        if (
            data.transactions.some(
                t => t.playerId === playerId
            )
        ) {

            throw new Error(
                "Player is already allocated"
            );
        }

        updateData({

            ...data,

            players: data.players.map(player =>

                player.id === playerId

                    ? {

                        ...player,

                        status: "Available"
                    }

                    : player
            )
        });
    }

    // RE-AUCTION ALL UNSOLD PLAYERS

    function reAuctionAll() {

        const assignedIds = new Set(

            data.transactions.map(
                t => t.playerId
            )
        );

        updateData({

            ...data,

            players: data.players.map(player =>

                player.status === "Unsold" &&
                !assignedIds.has(player.id)

                    ? {

                        ...player,

                        status: "Available"
                    }

                    : player
            )
        });
    }

    // CONTEXT VALUES

    const value = {

        data,

        updateData,

        // PLAYER MANAGEMENT

        addPlayer,

        editPlayer,

        deletePlayer,

        // CATEGORY PRICES

        getBasePrice,

        getLowestBasePrice,

        // TEAM MANAGEMENT

        getTeamPlayers,

        getSpentPoints,

        getRemainingPoints,

        getMaxBid,

        getMinimumRequiredPlayers,

        getAvailableSlots,

        getReservedPoints,

        // RETENTION MANAGEMENT

        getRetainedCount,

        getRetentionSlots,

        canRetainPlayer,

        retainPlayer,

        // AUCTION MANAGEMENT

        canBuyPlayer,

        sellPlayer,

        editSale,

        undoSale,

        // UNSOLD MANAGEMENT

        markUnsold,

        makeAvailable,

        reAuctionAll
    };

    return (

        <AuctionContext.Provider value={value}>

            {children}

        </AuctionContext.Provider>
    );
}

// CUSTOM HOOK

export function useAuction() {

    const context = useContext(AuctionContext);

    if (!context) {

        throw new Error(

            "useAuction must be used inside AuctionProvider"
        );
    }

    return context;
}

export default AuctionProvider;