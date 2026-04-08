import { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { Search, Loader2, User, Mail, Calendar, ExternalLink, Trash2, AlertTriangle, CheckCircle2, ChevronRight, LayoutGrid, Sparkles } from 'lucide-react';
import { DualText } from './DualText';

export default function ShopOwnerDashboard() {
  const [searchEmail, setSearchEmail] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [userRecommendations, setUserRecommendations] = useState<any[]>([]);
  const [isLoadingRecommendations, setIsLoadingRecommendations] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchEmail.trim()) return;

    setIsSearching(true);
    setError(null);
    setSelectedUser(null);
    setUserRecommendations([]);

    try {
      // Search for user by full_name in profiles
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .ilike('full_name', `%${searchEmail}%`);

      if (error) throw error;
      setSearchResults(data || []);
      
      if (data && data.length === 0) {
        setError("No users found with that name. / لم يتم العثور على مستخدمين بهذا الاسم.");
      }
    } catch (err: any) {
      console.error('Search error:', err);
      setError(err.message || 'Failed to search users.');
    } finally {
      setIsSearching(false);
    }
  };

  const fetchUserRecommendations = async (userId: string, profile: any) => {
    setIsLoadingRecommendations(true);
    setSelectedUser(profile);
    setError(null);

    try {
      const { data, error } = await supabase
        .from('recommendations')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setUserRecommendations(data || []);
    } catch (err: any) {
      console.error('Fetch error:', err);
      setError(err.message || 'Failed to fetch recommendations.');
    } finally {
      setIsLoadingRecommendations(false);
    }
  };

  const deleteRecommendation = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this recommendation?')) return;

    try {
      const { error } = await supabase
        .from('recommendations')
        .delete()
        .eq('id', id);

      if (error) throw error;
      setUserRecommendations(prev => prev.filter(rec => rec.id !== id));
    } catch (err: any) {
      console.error('Delete error:', err);
      alert('Failed to delete recommendation.');
    }
  };

  return (
    <div className="space-y-12 animate-in fade-in duration-700">
      <div className="text-center space-y-4">
        <h2 className="text-3xl md:text-5xl font-black text-white uppercase tracking-tight text-glow-cyan">
          <DualText ar="لوحة تحكم صاحب المحل" en="Shop Owner Dashboard" />
        </h2>
        <p className="text-white/60 max-w-2xl mx-auto font-medium">
          <DualText 
            ar="ابحث عن زبائنك وشوف النظارات اللي اقترحها الذكاء الاصطناعي الهم." 
            en="Search for your customers and view their AI-powered eyewear recommendations." 
          />
        </p>
      </div>

      <div className="max-w-2xl mx-auto">
        <form onSubmit={handleSearch} className="relative group">
          <input
            type="text"
            value={searchEmail}
            onChange={(e) => setSearchEmail(e.target.value)}
            placeholder="Search by customer name... / ابحث باسم الزبون..."
            className="w-full pl-14 pr-6 py-5 bg-brand-card border border-brand-cyan/20 rounded-[2rem] text-white placeholder-white/20 focus:outline-none focus:ring-2 focus:ring-brand-cyan focus:border-transparent transition-all shadow-2xl"
          />
          <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-6 h-6 text-brand-cyan opacity-50 group-focus-within:opacity-100 transition-opacity" />
          <button
            type="submit"
            disabled={isSearching}
            className="absolute right-3 top-1/2 -translate-y-1/2 px-6 py-2.5 bg-brand-cyan text-brand-dark rounded-full font-black text-xs uppercase tracking-widest hover:scale-105 active:scale-95 transition-all disabled:opacity-50"
          >
            {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : "Search"}
          </button>
        </form>
      </div>

      {error && (
        <div className="max-w-2xl mx-auto p-4 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-400 flex items-center gap-3 text-sm font-bold">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          {error}
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Search Results / User List */}
        <div className="lg:col-span-1 space-y-6">
          <h3 className="text-xl font-black text-white uppercase tracking-tight flex items-center gap-3">
            <User className="w-5 h-5 text-brand-cyan" />
            <DualText ar="الزبائن" en="Customers" />
          </h3>
          
          <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
            {searchResults.length > 0 ? (
              searchResults.map((profile) => (
                <button
                  key={profile.id}
                  onClick={() => fetchUserRecommendations(profile.id, profile)}
                  className={`w-full p-5 rounded-2xl border transition-all text-right flex items-center justify-between group ${
                    selectedUser?.id === profile.id 
                      ? 'bg-brand-cyan/10 border-brand-cyan/40 shadow-[0_0_20px_rgba(0,242,255,0.1)]' 
                      : 'bg-brand-card border-brand-cyan/5 hover:border-brand-cyan/20'
                  }`}
                >
                  <div className="space-y-1 text-left">
                    <div className="font-bold text-white group-hover:text-brand-cyan transition-colors">{profile.full_name}</div>
                    <div className="text-xs text-white/40 font-mono">{profile.whatsapp_number || 'No WhatsApp'}</div>
                  </div>
                  <ChevronRight className={`w-5 h-5 transition-transform ${selectedUser?.id === profile.id ? 'text-brand-cyan rotate-90' : 'text-white/20'}`} />
                </button>
              ))
            ) : !isSearching && (
              <div className="p-8 bg-brand-card rounded-2xl border border-dashed border-brand-cyan/10 text-center text-white/20">
                <DualText ar="لا يوجد نتائج" en="No search results" />
              </div>
            )}
          </div>
        </div>

        {/* Recommendations Detail */}
        <div className="lg:col-span-2 space-y-6">
          <h3 className="text-xl font-black text-white uppercase tracking-tight flex items-center gap-3">
            <LayoutGrid className="w-5 h-5 text-brand-cyan" />
            <DualText ar="التوصيات" en="Recommendations" />
          </h3>

          {isLoadingRecommendations ? (
            <div className="h-[400px] bg-brand-card rounded-[2.5rem] border border-brand-cyan/5 flex flex-col items-center justify-center space-y-4">
              <Loader2 className="w-12 h-12 animate-spin text-brand-cyan" />
              <div className="text-brand-cyan font-bold tracking-widest uppercase text-xs">Loading data...</div>
            </div>
          ) : selectedUser ? (
            <div className="space-y-8">
              <div className="bg-brand-cyan/5 p-8 rounded-[2.5rem] border border-brand-cyan/20 flex flex-col md:flex-row gap-8 items-center">
                <div className="w-20 h-20 rounded-3xl bg-brand-cyan/10 flex items-center justify-center border border-brand-cyan/20 shrink-0">
                  <User className="w-10 h-10 text-brand-cyan" />
                </div>
                <div className="space-y-2 text-center md:text-right flex-1">
                  <h4 className="text-2xl font-black text-white uppercase tracking-tight">{selectedUser.full_name}</h4>
                  <div className="flex flex-wrap justify-center md:justify-start gap-4 text-sm">
                    <div className="flex items-center gap-2 text-white/60">
                      <Mail className="w-4 h-4 text-brand-cyan" />
                      <span>{selectedUser.whatsapp_number || 'No WhatsApp'}</span>
                    </div>
                    {selectedUser.ipd_measurement && (
                      <div className="flex items-center gap-2 text-brand-cyan font-bold">
                        <Sparkles className="w-4 h-4" />
                        <span>IPD: {selectedUser.ipd_measurement}mm</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                {userRecommendations.length > 0 ? (
                  userRecommendations.map((rec) => (
                    <div key={rec.id} className="bg-brand-card p-6 rounded-[2rem] border border-brand-cyan/10 space-y-6 hover:border-brand-cyan/30 transition-all group relative">
                      <button
                        onClick={() => deleteRecommendation(rec.id)}
                        className="absolute top-4 left-4 p-2 text-white/20 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>

                      {rec.image_url && (
                        <div className="aspect-video bg-brand-dark rounded-2xl overflow-hidden flex items-center justify-center p-4 border border-white/5">
                          <img src={rec.image_url} alt={rec.frame_name} className="max-w-full max-h-full object-contain" referrerPolicy="no-referrer" />
                        </div>
                      )}
                      
                      <div className="space-y-3">
                        <div className="flex justify-between items-start">
                          <h5 className="font-black text-lg text-white uppercase tracking-tight">{rec.frame_name}</h5>
                          <div className="text-[10px] text-white/40 font-mono">
                            {new Date(rec.created_at).toLocaleDateString()}
                          </div>
                        </div>
                        <div className="text-sm text-white/70 leading-relaxed line-clamp-4 whitespace-pre-wrap">
                          {rec.reasoning}
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="md:col-span-2 p-12 bg-brand-card rounded-[2.5rem] border border-dashed border-brand-cyan/10 text-center space-y-4">
                    <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto">
                      <LayoutGrid className="w-8 h-8 text-white/10" />
                    </div>
                    <div className="text-white/20 font-bold">No recommendations found for this user.</div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="h-[400px] bg-brand-card rounded-[2.5rem] border border-brand-cyan/5 flex flex-col items-center justify-center text-white/20 text-center px-8 space-y-6">
              <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center border border-white/10">
                <Search className="w-10 h-10 text-white/10" />
              </div>
              <div className="max-w-xs font-medium">
                <DualText 
                  ar="اختار زبون من القائمة عشان تشوف النظارات اللي اقترحها الذكاء الاصطناعي إله." 
                  en="Select a customer from the list to view their AI-curated eyewear recommendations." 
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
