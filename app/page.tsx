// app/page.tsx
'use client';

import { useState, useRef } from 'react';
import { toPng } from 'html-to-image';
import { Search, BookOpen, Download, X } from 'lucide-react';

// Google FontsをNext.jsの機能で読み込む
import { Zen_Maru_Gothic } from 'next/font/google';

const zenMaru = Zen_Maru_Gothic({
  weight: ['400', '700'],
  subsets: ['latin'],
  display: 'swap',
});

type Book = {
  id: string;
  title: string;
  authors: string;
  thumbnail: string;
};

export default function Home() {
  const [query, setQuery] = useState('');
  const [books, setBooks] = useState<Book[]>([]);
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [quote, setQuote] = useState('');
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  // 本を検索
  const searchBooks = async () => {
    if (!query) return;
    setLoading(true);
    try {
      const res = await fetch(`https://www.googleapis.com/books/v1/volumes?q=${query}&maxResults=12`);
      const data = await res.json();
      
      const items = (data.items || []).map((item: any) => {
        let img = item.volumeInfo.imageLinks?.thumbnail || '';
        // HTTPをHTTPSに変換
        img = img.replace('http://', 'https://');
        img = img.replace('&edge=curl', '');
        img = img.replace('&zoom=1', '&zoom=1');
        return {
          id: item.id,
          title: item.volumeInfo.title || 'タイトル不明',
          authors: (item.volumeInfo.authors || []).join(', '),
          thumbnail: img,
        };
      });
      setBooks(items);
    } catch (e) {
      alert('検索エラー');
    } finally {
      setLoading(false);
    }
  };

  // カードを保存
  const saveCard = async () => {
    if (!cardRef.current) return;
    try {
      // html-to-image を使用
      const dataUrl = await toPng(cardRef.current, {
        cacheBust: true, // キャッシュ対策
        pixelRatio: 3, 
      });
      
      const link = document.createElement('a');
      link.download = `shiori-note-${Date.now()}.png`;
      link.href = dataUrl;
      link.click();
    } catch (e) {
      console.error(e);
      alert('保存に失敗しました');
    }
  };

  return (
    <div className={`min-h-screen bg-[#fdf6f0] text-gray-800 p-4 md:p-8 ${zenMaru.className}`}>
      <main className="max-w-4xl mx-auto">
        {/* ヘッダー */}
        <header className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-700 mb-2">📚 Shiori Note</h1>
          <p className="text-sm text-gray-500">Next.js版：読書カードジェネレーター</p>
        </header>

        {/* 1. 検索モード */}
        {!selectedBook ? (
          <div className="space-y-6">
            <div className="flex gap-2 bg-white p-2 rounded-2xl shadow-sm border border-pink-100">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && searchBooks()}
                placeholder="本のタイトルや著者名..."
                className="flex-1 p-2 outline-none bg-transparent"
              />
              <button 
                onClick={searchBooks}
                className="bg-pink-400 text-white p-3 rounded-xl hover:bg-pink-500 transition"
              >
                <Search size={20} />
              </button>
            </div>

            {loading && <div className="text-center text-pink-400">検索中...</div>}

            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {books.map((book) => (
                <div 
                  key={book.id} 
                  onClick={() => setSelectedBook(book)}
                  className="bg-white p-3 rounded-xl shadow-sm hover:shadow-md transition cursor-pointer flex flex-col items-center text-center gap-2 border border-transparent hover:border-pink-200"
                >
                  {book.thumbnail ? (
                    // 検索一覧では直接GoogleのURLを表示してOK（高速化のため）
                    <img src={book.thumbnail} alt="" className="h-32 object-contain shadow-md" />
                  ) : (
                    <div className="h-32 w-24 bg-gray-100 flex items-center justify-center rounded">
                      <BookOpen className="text-gray-300" />
                    </div>
                  )}
                  <div className="text-xs">
                    <p className="font-bold line-clamp-2">{book.title}</p>
                    <p className="text-gray-400 line-clamp-1">{book.authors}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          /* 2. 編集 & プレビューモード */
          <div className="grid md:grid-cols-2 gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            
            {/* 左側：入力フォーム */}
            <div className="space-y-4 order-2 md:order-1">
              <button 
                onClick={() => setSelectedBook(null)}
                className="text-sm text-gray-500 flex items-center gap-1 hover:text-pink-500 mb-4"
              >
                <X size={16} /> 検索に戻る
              </button>

              <div className="bg-white p-6 rounded-2xl shadow-sm space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-400 mb-1">心に残ったフレーズ</label>
                  <textarea 
                    value={quote}
                    onChange={(e) => setQuote(e.target.value)}
                    rows={3}
                    className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-pink-200 outline-none resize-none bg-gray-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 mb-1">ひとこと感想</label>
                  <textarea 
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    rows={4}
                    className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-pink-200 outline-none resize-none bg-gray-50"
                  />
                </div>
              </div>

              <button 
                onClick={saveCard}
                className="w-full bg-gray-800 text-white font-bold py-4 rounded-xl shadow-lg hover:bg-gray-700 transition flex justify-center items-center gap-2"
              >
                <Download size={20} /> 画像として保存
              </button>
              <p className="text-xs text-center text-gray-400">※長押し保存もできます</p>
            </div>

            {/* 右側：プレビューカード（ここを画像化する） */}
            <div className="flex justify-center items-start order-1 md:order-2">
              <div 
                ref={cardRef}
                className="relative bg-[#fffaf5] p-8 w-[320px] shadow-2xl text-center overflow-hidden"
                style={{
                  // 紙の質感をCSSで表現
                  backgroundImage: 'radial-gradient(#ece0d1 1px, transparent 1px)',
                  backgroundSize: '20px 20px',
                }}
              >
                {/* 装飾テープ */}
                <div className="absolute top-0 left-0 w-full h-3 bg-pink-200/50"></div>
                
                <div className="text-right text-[10px] text-gray-400 font-mono mb-6">
                  {new Date().toLocaleDateString('ja-JP').replace(/\//g, '.')}
                </div>

                {/* 本の表紙：ここがポイント！自作APIを経由させる */}
                <div className="flex justify-center mb-6">
                  {selectedBook.thumbnail ? (
                    <img 
                      // ★★★ ここでAPIルートを通す ★★★
                      src={`/api/proxy?url=${encodeURIComponent(selectedBook.thumbnail)}`}
                      crossOrigin="anonymous"
                      alt="cover" 
                      className="w-28 h-auto shadow-md rotate-2 border-2 border-white"
                    />
                  ) : (
                    <div className="w-28 h-40 bg-gray-200 flex items-center justify-center rotate-2">
                      <BookOpen className="text-gray-400" />
                    </div>
                  )}
                </div>

                <h2 className="text-lg font-bold text-gray-800 leading-tight mb-1">
                  {selectedBook.title}
                </h2>
                <p className="text-xs text-gray-500 mb-8">
                  {selectedBook.authors}
                </p>

                {quote && (
                  <div className="mb-8 relative px-2">
                     <span className="absolute top-0 left-0 text-4xl text-pink-300 font-serif leading-none -translate-y-2 opacity-50">“</span>
                     <p className="font-bold text-gray-700 leading-relaxed text-sm py-2">
                       {quote}
                     </p>
                     <span className="absolute bottom-0 right-0 text-4xl text-pink-300 font-serif leading-none translate-y-4 opacity-50">”</span>
                  </div>
                )}

                {comment && (
                  <p className="text-xs text-gray-600 leading-relaxed font-medium mb-8 whitespace-pre-wrap">
                    {comment}
                  </p>
                )}

                <div className="border-t border-gray-200/50 pt-4 mt-auto">
                  <p className="text-[10px] text-gray-400">Created with Shiori Note</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}