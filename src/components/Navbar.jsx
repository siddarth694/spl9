import { NavLink } from "react-router-dom";
import {
    LayoutDashboard,
    Users,
    Gavel,
    Shield,
    History,
    Settings
} from "lucide-react";

function Navbar() {

    const links = [
        { name: "Dashboard", path: "/", icon: LayoutDashboard },
        { name: "Players", path: "/players", icon: Users },
        { name: "Auction", path: "/auction", icon: Gavel },
        { name: "Teams", path: "/teams", icon: Shield },
        { name: "History", path: "/history", icon: History },
        { name: "Settings", path: "/settings", icon: Settings }
    ];

    return (
        <nav className="bg-slate-900 border-b border-slate-700 sticky top-0 z-50">

            <div className="px-6 py-4 flex flex-wrap items-center justify-between gap-4">

                <div>
                    <h1 className="text-3xl font-black text-yellow-400">
                        SPL 9
                    </h1>

                    <p className="text-xs text-slate-400">
                        AUCTION MANAGER
                    </p>
                </div>

                <div className="flex flex-wrap gap-2">

                    {links.map(({ name, path, icon: Icon }) => (

                        <NavLink
                            key={path}
                            to={path}
                            end={path === "/"}
                            className={({ isActive }) =>
                                `flex items-center gap-2 px-4 py-3 rounded-lg transition ${
                                    isActive
                                        ? "bg-yellow-400 text-black font-bold"
                                        : "text-slate-300 hover:bg-slate-800"
                                }`
                            }
                        >
                            <Icon size={18} />
                            {name}
                        </NavLink>

                    ))}

                </div>
            </div>
        </nav>
    );
}

export default Navbar;