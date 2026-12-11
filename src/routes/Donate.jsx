import React, {Component} from 'react';
import {Link} from 'react-router-dom';
import {Elements} from '@stripe/react-stripe-js';
import {loadStripe} from '@stripe/stripe-js';
import Footer from '../page/Footer';
import TallyPanel from '../stripe/TallyPanel';
import ChargeForm from '../stripe/ChargeForm';
import AppConstants from "../constants.js";
import './Donate.css';

const stripePromise = AppConstants.STRIPE_PUBLISHABLE_KEY ? loadStripe(AppConstants.STRIPE_PUBLISHABLE_KEY) : null;

class Donate extends Component {
    constructor(props) {
        super(props);
        this.handleDonationAmountChange = this.handleDonationAmountChange.bind(this);
        this.state = {donationInput: "", donationAmount: 0, donationFees: 0, donationTotal: 0, donationCents: 0, donationInputError: true, donationInputTouched: false};
    }

    handleDonationAmountChange(input) {
        const value = String(input).replace(/,/g, '').trim();
        const parsed = Number(value);
        if (!/^\d+(\.\d{0,2})?$/.test(value) || !Number.isFinite(parsed) || parsed < 1 || parsed > 10000) {
            this.setState({donationInput: String(input), donationAmount: 0, donationFees: 0, donationTotal: 0, donationCents: 0, donationInputError: true, donationInputTouched: true});
            return;
        }
        const donationCents = Math.round(parsed * 100);
        const donationAmount = donationCents / 100;
        this.setState({donationInput: String(input), donationAmount: donationAmount, donationFees: 0, donationTotal: donationAmount, donationCents: donationCents, donationInputError: false, donationInputTouched: true});
    }

    componentDidMount() {
        window.scrollTo(0, 0);
    }

    render() {
        return (
            <div>
                <div className="layoutContainer donatePage">
                    <h1>{AppConstants.HERO_TITLE}</h1><Link to="/">&laquo; Return Home</Link>
                    <div className="donateContentGrid">
                        <div className="tallyColumn">
                            <TallyPanel onDonationChange={this.handleDonationAmountChange} donationInput={this.state.donationInput} donationAmount={this.state.donationAmount} donationFees={this.state.donationFees} donationTotal={this.state.donationTotal} donationInputError={this.state.donationInputError} donationInputTouched={this.state.donationInputTouched} />
                        </div>
                        <div className="formColumn">
                            {stripePromise ? <Elements stripe={stripePromise}>
                                <ChargeForm onDonationChange={this.handleDonationAmountChange} donationAmount={this.state.donationAmount} donationCents={this.state.donationCents} totalChargeAmount={this.state.donationTotal} donationInputError={this.state.donationInputError} />
                            </Elements> : <p role="alert">Card payments are not configured. Set VITE_STRIPE_PUBLISHABLE_KEY.</p>}
                        </div>
                    </div>
                </div>
                <Footer beneficiary={AppConstants.FOOTER_BENEFICIARY} organization={AppConstants.FOOTER_ORGANIZATION} organization_subheading={AppConstants.FOOTER_ORGANIZATION_SUBHEADING} />
            </div>
        );
    }
}

export default Donate;
