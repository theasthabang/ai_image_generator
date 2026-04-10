import React, { useState, useEffect } from 'react';

function App() {
  const [prompt, setPrompt] = useState("");
  const [count, setCount] = useState(1);
  const [imageUrls, setImageUrls] = useState([]);
  const [loading, setLoading] = useState(false);
  
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);

  const fetchHistory = async () => {
    try {
      const response = await fetch("http://localhost:4000/graphql", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: `
            query {
              getHistory {
                id
                originalPrompt
                enhancedPrompt
                imageUrl
                timestamp
              }
            }
          `
        })
      });
      const result = await response.json();
      if (result.data && result.data.getHistory) {
        setHistory(result.data.getHistory);
      }
    } catch (err) {
      console.error("Failed to fetch history", err);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!prompt) return;

    setLoading(true);
    setImageUrls([]); // Reset current generated array

    try {
      const response = await fetch("http://localhost:4000/graphql", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: `
            mutation Enhance($input: String!, $count: Int!) {
              enhancePrompt(input: $input, count: $count)
            }
          `,
          variables: { input: prompt, count: parseInt(count) }
        })
      });

      const result = await response.json();
      if (result.data && result.data.enhancePrompt) {
        setImageUrls(result.data.enhancePrompt); // It's an array of URLs now
        fetchHistory(); 
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden flex flex-col items-center p-6 bg-slate-950 font-sans">
      <div className="fixed top-[-10%] left-[-10%] w-[40%] h-[40%] bg-purple-600 rounded-full mix-blend-multiply filter blur-[128px] opacity-20 animate-blob pointer-events-none"></div>
      <div className="fixed top-[20%] right-[-10%] w-[40%] h-[40%] bg-blue-600 rounded-full mix-blend-multiply filter blur-[128px] opacity-20 animate-blob animation-delay-2000 pointer-events-none"></div>

      <div className="z-10 w-full max-w-6xl flex flex-col items-center mb-20 mt-10">
        <h1 className="text-5xl md:text-7xl font-extrabold text-transparent bg-clip-text bg-gradient-to-br from-purple-400 to-pink-500 mb-6 text-center tracking-tighter drop-shadow-sm">
          AI Creation Engine
        </h1>
        <p className="text-slate-400 text-lg md:text-xl mb-12 text-center max-w-2xl leading-relaxed">
          Generate multiple distinct masterpieces strictly based on your core prompt.
        </p>

        <form onSubmit={handleGenerate} className="w-full max-w-4xl mb-12">
          <div className="glass-panel rounded-3xl p-3 flex flex-col md:flex-row items-center gap-4 shadow-2xl transition-all duration-300 focus-within:ring-2 focus-within:ring-purple-500/50">
            <input
              type="text"
              className="flex-1 bg-transparent border-none outline-none text-slate-100 placeholder-slate-500 text-xl px-6 py-4 w-full"
              placeholder="e.g., A sprawling ancient forest..."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              disabled={loading}
            />
            <div className="flex bg-slate-900/50 rounded-xl items-center px-4 py-2 border border-slate-700/50">
               <span className="text-slate-400 text-sm mr-4 hidden md:block">Variations:</span>
               <select 
                 className="bg-transparent text-slate-100 outline-none cursor-pointer font-bold"
                 value={count}
                 onChange={(e) => setCount(e.target.value)}
                 disabled={loading}
               >
                 <option value="1" className="bg-slate-800">1</option>
                 <option value="2" className="bg-slate-800">2</option>
                 <option value="3" className="bg-slate-800">3</option>
                 <option value="4" className="bg-slate-800">4</option>
               </select>
            </div>
            <button
              type="submit"
              disabled={loading || !prompt}
              className="w-full md:w-auto px-10 py-5 rounded-2xl bg-gradient-to-r from-purple-600 to-pink-600 font-bold text-white shadow-xl hover:shadow-purple-500/30 hover:scale-105 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center text-lg z-20 cursor-pointer"
            >
               {loading ? (
                 <div className="flex items-center gap-2">
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Generating...
                 </div>
               ) : "Generate Images"}
            </button>
          </div>
        </form>

        {/* Dynamic Image Results Grid */}
        <div className="w-full max-w-6xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-20">
            {loading && (
               <div className="col-span-full h-[400px] glass-panel rounded-3xl flex flex-col items-center justify-center shadow-2xl relative overflow-hidden backdrop-blur-md">
                 <div className="w-24 h-24 border-[6px] border-purple-500 border-t-transparent rounded-full animate-spin mb-8"></div>
                 <p className="text-purple-300 animate-pulse font-bold text-2xl tracking-wider">Dreaming {count} variations...</p>
                 <p className="text-slate-400 text-base mt-3 font-medium">Communicating with generation API</p>
               </div>
            )}

            {!loading && imageUrls.length > 0 && imageUrls.map((url, idx) => (
              <div key={idx} className="glass-panel rounded-[2rem] p-2 shadow-2xl overflow-hidden aspect-square flex items-center justify-center relative group">
                <img 
                  src={url} 
                  alt={`Variation ${idx+1}`} 
                  className="w-full h-full object-cover rounded-[1.5rem] transition-transform duration-1000 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-6 pointer-events-none rounded-[2rem]">
                  <div className="w-full flex justify-between items-center z-30 pointer-events-auto">
                    <span className="text-white/80 font-bold tracking-wide text-sm">Var {idx + 1}</span>
                    <a href={url} target="_blank" rel="noreferrer" className="bg-white/20 hover:bg-white text-white hover:text-slate-900 border border-white/40 backdrop-blur-lg px-4 py-2 rounded-xl text-sm font-bold transition-all shadow-lg flex items-center gap-2 cursor-pointer z-50 hover:scale-105">
                      Download
                    </a>
                  </div>
                </div>
              </div>
            ))}
        </div>

        {/* Database History Gallery Section */}
        <div className="w-full mt-10 max-w-7xl z-10 block">
          <div className="flex items-center gap-4 mb-10 w-full border-b border-slate-800/80 pb-6 px-4">
             <h2 className="text-4xl font-extrabold text-slate-100 tracking-tight">Global History</h2>
             <span className="bg-gradient-to-r from-purple-600/30 to-pink-600/30 text-pink-300 text-xs font-bold px-4 py-1.5 rounded-full border border-pink-500/20 backdrop-blur-md shadow-sm">SQLite</span>
          </div>

          {historyLoading ? (
            <div className="text-slate-500 text-center py-20 animate-pulse text-lg">Fetching Archives...</div>
          ) : history.length === 0 ? (
            <div className="text-slate-500 text-center py-20 text-lg glass-panel rounded-3xl p-10 max-w-2xl mx-auto border-dashed border-slate-700/50">Your gallery is empty. Spark your imagination above!</div>
          ) : (
             <div className="columns-1 sm:columns-2 md:columns-3 lg:columns-4 gap-6 space-y-6 px-4">
              {history.map(item => (
                <div key={item.id} className="glass-panel rounded-3xl overflow-hidden break-inside-avoid shadow-2xl hover:border-purple-500/50 hover:shadow-purple-900/20 transition-all duration-500 flex flex-col cursor-pointer group relative">
                   <div className="relative overflow-hidden w-full aspect-[4/5]">
                     <img src={item.imageUrl} alt={item.originalPrompt} className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110" loading="lazy" />
                     <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/40 to-transparent opacity-80 group-hover:opacity-90 transition-opacity duration-300 flex flex-col justify-end p-5">
                       <p className="text-pink-300 font-bold text-[1rem] leading-snug line-clamp-3 filter drop-shadow-lg mb-2">"{item.originalPrompt}"</p>
                       <div className="text-[0.65rem] text-slate-400 font-mono tracking-wider opacity-80 uppercase flex items-center justify-between">
                         <span>{new Date(item.timestamp + "Z").toLocaleDateString()}</span>
                         <a href={item.imageUrl} target="_blank" rel="noreferrer" className="bg-white/20 p-2 rounded-full hover:bg-white hover:text-slate-900 transition-colors pointer-events-auto">
                           <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
                         </a>
                       </div>
                     </div>
                   </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}

export default App;
