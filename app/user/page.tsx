export default function MobileView() {
    return (
      <div className="max-w-md h-screen relative bg-gray-100">
        {/* Header */}
        <header className="bg-pink-500 text-white p-4 text-center">
          <h1 className="text-lg font-bold">반려동물 1등 쇼핑몰</h1>
        </header>
  
        {/* Search Section */}
        <section className="p-4">
          <input
            type="text"
            placeholder="어떤 상품을 찾으시나요?"
            className="w-full p-2 border border-gray-300 rounded-lg focus:outline-none focus:border-pink-500"
          />
          <div className="mt-2 flex flex-wrap gap-2">
            {['유통기한임박', '호캉이', '터키츄', '베베패드'].map((tag) => (
              <button
                key={tag}
                className="bg-pink-100 text-pink-600 px-3 py-1 rounded-full text-sm"
              >
                {tag}
              </button>
            ))}
          </div>
        </section>
  
        {/* Category Section */}
        <section className="p-4 bg-white">
          <div className="grid grid-cols-4 gap-4">
            {['사료', '간식', '의류', '장난감'].map((category) => (
              <div key={category} className="text-center">
                <div className="w-16 h-16 bg-pink-100 rounded-full flex items-center justify-center">
                  <span className="text-pink-500 text-lg font-bold">{category}</span>
                </div>
                <p className="mt-2 text-sm text-gray-600">{category}</p>
              </div>
            ))}
          </div>
        </section>
  
        {/* Footer */}
        <footer className="fixed max-w-md bottom-0  w-full bg-white shadow-md">
          <nav className="flex justify-around p-4">
            {['홈', '카테고리', '장바구니', '마이페이지'].map((menu) => (
              <button
                key={menu}
                className="flex flex-col items-center text-gray-600"
              >
                <span className="w-6 h-6 bg-pink-100 rounded-full"></span>
                <span className="text-sm mt-1">{menu}</span>
              </button>
            ))}
          </nav>
        </footer>
      </div>
    );
  }
  