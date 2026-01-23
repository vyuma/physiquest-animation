import React from 'react'; 
import ToggleSwitch from './ToggleSwitch';


const Headers = () => {
    return (
        <div className="w-full bg-slate-800 h-20 flex justify-center items-center shadow-lg border-b border-cyan-500/30">
            <h1 className="text-cyan-400 text-3xl mr-10 font-bold tracking-wide">Physiquest Animation Generator</h1>
            <ToggleSwitch />
        </div>
    );
}

export default Headers;