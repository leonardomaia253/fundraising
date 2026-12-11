import React from 'react';
import { Link } from 'react-router-dom';
import Moment from 'react-moment';

import './DonorList.css';
import formatCurrency from '../formatCurrency';

class DonorList extends React.Component {
    render() {

        return (
            <div className="containerDonorList">
                <div className="titleDonors">Donations ({this.props.donors})</div>

                <div>
                    {(Array.isArray(this.props.donorList) ? this.props.donorList : []).map((donation, index) =>
                        <div className="itemDonation" key={index} id={index}>
                            <div className="donationDetails">
                            <div className="donationAmount">{formatCurrency(donation.amount)}</div>
                            <div className="donationDate"><Moment title={donation.created} fromNow>{donation.created}</Moment></div>
                            </div>
                            <div className="donationMessage">
                                <div className="donorName">{donation.name}</div>
                                <div className="donorMessage">{donation.message}</div>
                            </div>
                        </div>

                    )}
                </div>

                {this.props.hasMore && <button type="button" className="loadMoreDonations" onClick={this.props.onLoadMore} disabled={this.props.loadingMore} aria-busy={this.props.loadingMore}>
                    {this.props.loadingMore ? "Loading…" : "Load more donations"}
                </button>}

                <div className="donateButtonContainer">
                    <p>Won't you help us?</p>
                    <Link className="donateLink" to="/donate">Donate Now</Link>
                </div>

            </div>
        );
    }
}

export default DonorList;
