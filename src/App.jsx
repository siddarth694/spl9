import { Routes, Route } from "react-router-dom";

import Navbar from "./components/Navbar.jsx";

import Dashboard from "./pages/Dashboard.jsx";
import Players from "./pages/Players.jsx";
import Auction from "./pages/Auction.jsx";
import Teams from "./pages/Teams.jsx";
import History from "./pages/History.jsx";
import Settings from "./pages/Settings.jsx";

function App() {

    return (
        <div className="min-h-screen">

            <Navbar />

            <Routes>

                <Route path="/" element={<Dashboard />} />

                <Route path="/players" element={<Players />} />

                <Route path="/auction" element={<Auction />} />

                <Route path="/teams" element={<Teams />} />

                <Route path="/history" element={<History />} />

                <Route path="/settings" element={<Settings />} />

            </Routes>

        </div>
    );
}

export default App;