import React from 'react';
import './Hero.css';

import DonationTracker from './DonationTracker';

class Hero extends React.Component {
    render() {
        return (
            <div className="layoutContainer">
                <div className="hero">
                    <div className="heroimagecontainer">
                        <img src={this.props.heroimage} alt={this.props.title} />
                    </div>
                    <div className="heroTrackerColumn">
                        <DonationTracker balance={this.props.balance} donors={this.props.donors} />
                    </div>
                </div>
                <div className="titleRow">
                        <h1>{this.props.title}</h1>
                </div>
            </div>
        );
    }
}

export default Hero;
