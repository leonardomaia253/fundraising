import React from 'react';
import { Link } from 'react-router-dom';
import './DonationTracker.css';
import formatCurrency from '../formatCurrency';

class DonationTracker extends React.Component {
    render() {
        return (
            <div className="tracker">
                <div className="raisedBalance">{formatCurrency(this.props.balance)}</div>
                <div className="raisedSoFarText">Raised from {(Number(this.props.donors) || 0).toLocaleString()} donors</div>
                <Link className="donateLink" to="/donate">Donate Now</Link>
            </div>
        );
    }
}

export default DonationTracker;
