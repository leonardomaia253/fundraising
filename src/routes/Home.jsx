import React, { Component } from 'react';
import Modal from 'react-modal';

// Page Components
import Hero from '../page/Hero';
import Main from '../page/Main';
import Footer from '../page/Footer';
import ShareButtons from '../page/ShareButtons';

// Application Constants
import AppConstants from "../constants.js";
import formatCurrency from "../formatCurrency";

const shareText = "Check this out: " + AppConstants.HERO_TITLE;

const heroimage = AppConstants.HERO_IMAGE;

class Home extends Component {
    constructor(props) {
        super(props);
        Modal.setAppElement('#root');
        this.state = {donationTotal: 0.00, donationCount: 0, donorList: [], donationCursor: "", loadingDonations: true, loadingMore: false, donationsError: "", showThankYou: false};
        this.closeThankYouModal = this.closeThankYouModal.bind(this);
        this.loadMoreDonations = this.loadMoreDonations.bind(this);
        this.loadDonations = this.loadDonations.bind(this);
    }

    componentDidMount() {

        // Scroll the browser window to the top when this page loads
        window.scrollTo(0,0);

        // Use the URLSearchParams API to see if we should display the Thank You modal
        const query = new URLSearchParams(this.props.location.search);
        this.setState({showThankYou: query.get("a") === "thank you"});

        this.loadDonations();
    }

    loadDonations() {
        this.setState({loadingDonations: true, donationsError: ""});
        fetch(AppConstants.PAYMENT_SERVER_URL + "/api/donations/list")
            .then((response) => {
                if (!response.ok) throw new Error("Donations are temporarily unavailable.");
                return response.json();
            })
            .then((data) => {
                const donations = Array.isArray(data.donations) ? data.donations : [];
                donations.sort((a, b) => new Date(b.created) - new Date(a.created));
                this.setState({donationTotal: Number(data.total_amount) || 0, donationCount: Number(data.donations_count) || 0, donorList: donations, donationCursor: data.next_cursor || "", loadingDonations: false, donationsError: ""});
            })
            .catch(() => this.setState({loadingDonations: false, donationsError: "Donation totals are temporarily unavailable."}));
    }

    closeThankYouModal() {
        this.setState({showThankYou: false});
    }

    loadMoreDonations() {
        if (!this.state.donationCursor || this.state.loadingMore) return;
        this.setState({loadingMore: true, donationsError: ""});
        const url = AppConstants.PAYMENT_SERVER_URL + "/api/donations/list?cursor=" + encodeURIComponent(this.state.donationCursor);
        fetch(url).then((response) => {
            if (!response.ok) throw new Error("Unable to load more donations.");
            return response.json();
        }).then((data) => {
            this.setState((state) => ({donorList: state.donorList.concat(data.donations || []), donationCursor: data.next_cursor || "", loadingMore: false}));
        }).catch(() => this.setState({loadingMore: false, donationsError: "More donations could not be loaded. Please try again."}));
    }

    render() {
        return (
            <div>
                <Modal
                    isOpen={this.state.showThankYou}
                    onRequestClose={this.closeThankYouModal}
                    className="thankYouModal"
                    overlayClassName="thankYouOverlay"
                    contentLabel="Thank You Popup Window"
                    >

                        <div className="thankYouModalBody">
                            <button className="close" onClick={this.closeThankYouModal} aria-label="Close thank you message">×</button>
                            <h1>Thank You!</h1>
                            <h2>Your generosity means the world to us.</h2>
                            <p>With your help, we have now raised <strong>{formatCurrency(this.state.donationTotal)}</strong> from <strong>{this.state.donationCount.toLocaleString()} donors</strong>! Would you mind spreading the word via the social media and email links below?</p>
                            <ShareButtons sharetext={shareText} />
                        </div>

                </Modal>
                <Hero title={AppConstants.HERO_TITLE} heroimage={heroimage} balance={this.state.donationTotal} donors={this.state.donationCount} />
                {this.state.loadingDonations && <p role="status" aria-live="polite">Loading donations…</p>}
                {this.state.donationsError && <p role="alert">{this.state.donationsError}</p>}
                {this.state.donationsError && !this.state.donorList.length && !this.state.donationCursor && <button type="button" onClick={this.loadDonations}>Retry loading donations</button>}
                <Main story={AppConstants.HOME_STORY} donors={this.state.donationCount} donorList={this.state.donorList} donationCursor={this.state.donationCursor} loadingMore={this.state.loadingMore} onLoadMore={this.loadMoreDonations} sharetext={shareText}></Main>
                <Footer beneficiary={AppConstants.FOOTER_BENEFICIARY} organization={AppConstants.FOOTER_ORGANIZATION} organization_subheading={AppConstants.FOOTER_ORGANIZATION_SUBHEADING} />
            </div>
        );
    }
}

export default Home;
