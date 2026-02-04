
import React, { useState, useEffect } from 'react';

interface LoginProps {
  onLogin: (name: string, pass: string) => boolean;
  dataError?: string | null;
}

const VERSES = [
  { text: "내가 너와 함께 있어 네가 어디로 가든지 너를 지키며 너를 이끌어 이 땅으로 돌아오게 할지라.", ref: "창세기 28:15" },
  { text: "두려워하지 말라 내가 너와 함께 함이라 놀라지 말라 나는 네 하나님이 됨이라.", ref: "이사야 41:10" },
  { text: "여호와는 나의 목자시니 내게 부족함이 없으리로다.", ref: "시편 23:1" },
  { text: "평안을 너희에게 끼치노니 곧 나의 평안을 너희에게 주노라.", ref: "요한복음 14:27" },
  { text: "수고하고 무거운 짐 진 자들아 다 내게로 오라 내가 너희를 쉬게 하리라.", ref: "마태복음 11:28" },
  { text: "너희 염려를 다 주께 맡기라 이는 그가 너희를 돌보심이라.", ref: "베드로전서 5:7" },
  { text: "내게 능력 주시는 자 안에서 내가 모든 것을 할 수 있느니라.", ref: "빌립보서 4:13" },
  { text: "항상 기뻐하라 쉬지 말고 기도하라 범사에 감사하라.", ref: "데살로니가전서 5:16-18" },
  { text: "아무 것도 염려하지 말고 다만 모든 일에 기도와 간구로 너희 구할 것을 감사함으로 하나님께 아뢰라.", ref: "빌립보서 4:6" },
  { text: "강하고 담대하라 두려워하지 말며 놀라지 말라 네가 어디로 가든지 네 하나님 여호와가 너와 함께 하느니라.", ref: "여호수아 1:9" },
  { text: "여호와는 마음이 상한 자를 가까이 하시고 충심으로 통회하는 자를 구원하시는도다.", ref: "시편 34:18" },
  { text: "우리가 알거니와 하나님을 사랑하는 자 곧 그의 뜻대로 부르심을 입은 자들에게는 모든 것이 합력하여 선을 이루느니라.", ref: "로마서 8:28" },
  { text: "믿음은 바라는 것들의 실상이요 보이지 않는 것들의 증거니라.", ref: "히브리서 11:1" },
  { text: "너는 마음을 다하여 여호와를 신뢰하고 네 명철을 의지하지 말라 너는 범사에 그를 인정하라 그리하면 네 길을 지도하시리라.", ref: "잠언 3:5-6" },
  { text: "오직 여호와를 앙망하는 자는 새 힘을 얻으리니 독수리가 날개치며 올라감 같을 것이요.", ref: "이사야 40:31" },
  { text: "내가 산을 향하여 눈을 들리라 나의 도움이 어디서 올까 나의 도움은 천지를 지으신 여호와에게서로다.", ref: "시편 121:1-2" },
  { text: "그러므로 하나님의 능하신 손 아래에서 겸손하라 때가 되면 너희를 높이시리라.", ref: "베드로전서 5:6" },
  { text: "하나님은 우리의 피난처시요 힘이시니 환난 중에 만날 큰 도움이시라.", ref: "시편 46:1" },
  { text: "여호와의 말씀이니라 너희를 향한 나의 생각을 내가 아나니 평안이요 재앙이 아니니라 너희에게 미래와 희망을 주는 것이니라.", ref: "예레미야 29:11" },
  { text: "그런즉 너희는 먼저 그의 나라와 그의 의를 구하라 그리하면 이 모든 것을 너희에게 더하시리라.", ref: "마태복음 6:33" },
  { text: "또 여호와를 기뻐하라 그가 네 마음의 소원을 네게 이루어 주시리로다.", ref: "시편 37:4" },
  { text: "네 짐을 여호와께 맡기라 그가 너를 붙드시고 의인의 요동함을 영원히 허락하지 아니하시리로다.", ref: "시편 55:22" },
  { text: "너의 하나님 여호와가 너의 가운데에 계시니 그는 구원을 베푸실 전능자이시라 그가 너로 말미암아 기쁨을 이기지 못하시며.", ref: "스바냐 3:17" },
  { text: "나에게 이르시기를 내 은혜가 네게 족하도다 이는 내 능력이 약한 데서 온전하여짐이라.", ref: "고린도후서 12:9" },
  { text: "주의 말씀은 내 발에 등이요 내 길에 빛이니이다.", ref: "시편 119:105" },
  { text: "소망의 하나님이 모든 기쁨과 평강을 믿음 안에서 너희에게 충만하게 하사 성령의 능력으로 소망이 넘치게 하시기를 원하노라.", ref: "로마서 15:13" },
  { text: "사람이 마음으로 자기의 길을 계획할지라도 그의 걸음을 인도하시는 이는 여호와시니라.", ref: "잠언 16:9" },
  { text: "너는 두려워하지 말라 내가 너를 구속하였고 내가 너를 지명하여 불렀나니 너는 내 것이라.", ref: "이사야 43:1" },
  { text: "사랑하는 자여 네 영혼이 잘됨 같이 네가 범사에 잘되고 강건하기를 내가 간구하노라.", ref: "요한삼서 1:2" },
  { text: "사람이 감당할 시험 밖에는 너희가 당한 것이 없나니 하나님은 미쁘사 너희가 감당하지 못할 시험 당함을 허락하지 아니하시고.", ref: "고린도전서 10:13" }
];

const Login: React.FC<LoginProps> = ({ onLogin, dataError }) => {
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [randomVerse, setRandomVerse] = useState<{text: string, ref: string} | null>(null);

  useEffect(() => {
    const randomIndex = Math.floor(Math.random() * VERSES.length);
    setRandomVerse(VERSES[randomIndex]);
  }, []);

  const isFormValid = name.trim().length > 0 && password.trim().length > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid) return;
    
    if (onLogin(name.trim(), password.trim())) {
      setError('');
    } else {
      setError('이름 또는 비밀번호가 일치하지 않습니다.');
    }
  };

  return (
    <div className="w-full max-w-[400px] bg-white rounded-[40px] p-10 flex flex-col items-center shadow-2xl shadow-indigo-200/40 border border-indigo-50 animate-in fade-in zoom-in duration-500">
      
      <div className="flex flex-col items-center justify-center mb-10 select-none">
        <h1 className="text-6xl font-black text-indigo-700 tracking-tighter">QT</h1>
        <p className="text-slate-500 font-black text-sm tracking-[0.2em] mt-2 uppercase">Manager</p>
      </div>

      {dataError && (
        <div className="w-full mb-6 p-4 bg-red-50 border border-red-100 rounded-2xl flex flex-col gap-2">
          <p className="text-red-600 text-xs font-black uppercase tracking-widest">⚠️ Data Sync Error</p>
          <p className="text-red-500 text-[11px] leading-relaxed font-medium">
            {dataError}
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="w-full space-y-4">
        <div className="space-y-1">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="이름"
            className="w-full h-14 bg-slate-50 border border-slate-200 rounded-2xl px-6 text-lg font-medium text-gray-900 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-600 transition-all"
            required
          />
        </div>

        <div className="space-y-1">
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="비밀번호"
            className="w-full h-14 bg-slate-50 border border-slate-200 rounded-2xl px-6 text-lg font-medium text-gray-900 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-600 transition-all"
            required
          />
        </div>

        {error && <p className="text-red-600 text-sm text-center font-black animate-pulse">{error}</p>}

        <button
          type="submit"
          disabled={!isFormValid || !!dataError}
          className={`w-full h-14 font-black text-lg rounded-2xl transition-all duration-300 mt-4 active:scale-95 shadow-xl ${
            (isFormValid && !dataError)
            ? 'bg-indigo-700 text-white hover:bg-indigo-800 shadow-indigo-200' 
            : 'bg-slate-200 text-slate-400 cursor-not-allowed'
          }`}
        >
          로그인
        </button>
      </form>

      {/* Bible Verse Section */}
      {randomVerse && (
        <div className="mt-10 p-6 bg-slate-50/50 rounded-3xl border border-slate-100 animate-in fade-in slide-in-from-top-2 duration-700 delay-300">
          <p className="text-slate-600 text-center text-[13px] leading-relaxed font-medium mb-3 italic">
            "{randomVerse.text}"
          </p>
          <p className="text-indigo-400 text-center text-[10px] font-black tracking-widest uppercase">
            — {randomVerse.ref}
          </p>
        </div>
      )}
    </div>
  );
};

export default Login;
