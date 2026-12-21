import styles from './CollectionPage.module.css';

interface Props {
  label: string;
  title: string;
  description: string;
  compact?: boolean;
}

const CollectionHeading = ({ label, title, description, compact }: Props) => (
  <header className={compact ? `${styles.heading} ${styles.compact}` : styles.heading}>
    <p className={styles.label}>{label}</p>
    <h1 className={styles.title}>{title}</h1>
    <p className={styles.description}>{description}</p>
  </header>
);

export default CollectionHeading;
