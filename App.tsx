
import React, { useState } from 'react';
import { Page } from './types';
import Header from './components/Header';
import Footer from './components/Footer';
import UrlToBarcode from './components/UrlToBarcode';
import ImageToBarcode from './components/ImageToBarcode';
import PdfToBarcode from './components/PdfToBarcode';
import VideoToBarcode from './components/VideoToBarcode';
import PrivacyPolicy from './components/PrivacyPolicy';

const App: React.FC = () => {
  const [activePage, setActivePage] = useState<Page>(Page.PDF);

  const renderPage = () => {
    switch (activePage) {
      case Page.URL:
        return <UrlToBarcode />;
      case Page.Image:
        return <ImageToBarcode />;
      case Page.PDF:
        return <PdfToBarcode />;
      case Page.Video:
        return <VideoToBarcode />;
      case Page.Privacy:
        return <PrivacyPolicy />;
      default:
        return <PdfToBarcode />;
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-white">
      <Header activePage={activePage} setActivePage={setActivePage} />
      <main className="flex-grow container mx-auto px-4 py-8">
        {renderPage()}
      </main>
      <Footer />
    </div>
  );
};

export default App;
