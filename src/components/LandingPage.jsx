import React, { useState } from 'react';
import Header from './Header';
import Showcase from './Showcase';
import WhatsNew from './WhatsNew';
import LandingFooter from './LandingFooter';
import Form from './Form';

const LandingPage = () => {
  const [isFormVisible, setIsFormVisible] = useState(false);

  return (
    <div className='overflow-hidden'>

      <Header onLoginClick={() => setIsFormVisible(true)} />
      <Showcase />
      <WhatsNew />

      <Form isVisibile={isFormVisible} onClose={() => setIsFormVisible(false)} />
        
      <LandingFooter />
    </div>
  );
};

export default LandingPage;
