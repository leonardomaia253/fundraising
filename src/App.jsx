import React from 'react';
import {BrowserRouter as Router, Route, Routes, useLocation} from 'react-router-dom';
import WebFont from 'webfontloader';
import Home from './routes/Home';
import Donate from './routes/Donate';

function HomeRoute() {
    const location = useLocation();
    return <Home location={location} />;
}

class App extends React.Component {
    componentDidMount() {
        WebFont.load({google: {families: ['Lato:400,400i,700,700i', 'sans-serif']}});
    }

    render() {
        return (
            <Router>
                <Routes>
                    <Route path="/" element={<HomeRoute />} />
                    <Route path="/donate" element={<Donate />} />
                </Routes>
            </Router>
        );
    }
}

export default App;
