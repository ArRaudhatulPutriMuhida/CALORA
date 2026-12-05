import Card from './Card.jsx';

export default function Stat({ icon: Icon, label, value, foot }) {
    return (
        <Card className="stat">
            <div className="stat-head">
                <span className="icon-circle"><Icon size={18} /></span>
                <span className="stat-label">{label}</span>
            </div>
            <strong className="stat-value">{value}</strong>
            {foot && <small className="stat-foot">{foot}</small>}
        </Card>
    );
}
