// src/components/Header/Header.jsx
import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, User, LogOut, Users, Upload, Key } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import Logo from '../../assets/Logo.png';
import { formatTreatyNumber } from '../../utils/treatyNameExtractor';
import ChangePassword from '../ChangePassword/ChangePassword';
import styles from './Header.module.css';

const Header = ({
  selectedTreaty,
  treatyList,
  loading,
  onOpenTreatySelector,
  onOpenUserManagement,
  onOpenTreatyManagement
}) => {
  const { user, logout } = useAuth();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const userMenuRef = useRef(null);

  const displayText = selectedTreaty
    ? formatTreatyNumber(selectedTreaty)
    : 'Select Treaty';

  const getUserDisplayName = () => {
    if (!user) return 'User';
    return user.name || user.full_name || user.email?.split('@')[0] || 'User';
  };

  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setShowUserMenu(false);
      }
    };

    if (showUserMenu) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [showUserMenu]);

  const handleLogout = () => {
    setShowUserMenu(false);
    logout();
  };

  const handleUserManagement = () => {
    setShowUserMenu(false);
    if (onOpenUserManagement) {
      onOpenUserManagement();
    }
  };

  const handleTreatyManagement = () => {
    setShowUserMenu(false);
    if (onOpenTreatyManagement) {
      onOpenTreatyManagement();
    }
  };

  const handleChangePassword = () => {
    setShowUserMenu(false);
    setShowChangePassword(true);
  };

  return (
    <>
      <div className={styles.header}>
        <div className={styles.container}>
          <div className={styles.leftSection}>
            <img src={Logo} alt="TAL Logo" className={styles.logo} />
            <span className={styles.title}>Reinsurance Treaty Assessment</span>
          </div>

          <div className={styles.rightSection}>
            <div className={styles.treatySelector}>
              <label className={styles.label}>Select Treaty:</label>
              <button
                className={styles.selectButton}
                onClick={onOpenTreatySelector}
                disabled={loading}
                aria-label="Open treaty selector"
              >
                {displayText}
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>

            {user && (
              <div className={styles.userMenuContainer} ref={userMenuRef}>
                <button
                  className={styles.userButton}
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  aria-label="User menu"
                  aria-expanded={showUserMenu}
                >
                  <User className="w-4 h-4" />
                  <span className={styles.userName}>{getUserDisplayName()}</span>
                  {isAdmin && (
                    <span className={styles.adminBadge}>Admin</span>
                  )}
                  <ChevronDown
                    className="w-4 h-4"
                    style={{
                      transform: showUserMenu ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: 'transform 0.2s'
                    }}
                  />
                </button>

                {showUserMenu && (
                  <div className={styles.userDropdown}>
                    <div className={styles.userInfo}>
                      <div className={styles.userInfoName}>
                        {getUserDisplayName()}
                      </div>
                      <div className={styles.userInfoEmail}>
                        {user.email}
                      </div>
                      {isAdmin && (
                        <div className={styles.userInfoRole}>
                          Administrator
                        </div>
                      )}
                    </div>

                    <div className={styles.menuDivider} />

                    {/* ✅ NEW: Change Password Option for ALL users */}
                    <button
                      className={styles.menuButton}
                      onClick={handleChangePassword}
                    >
                      <Key className="w-4 h-4" />
                      Change Password
                    </button>

                    {isAdmin && (
                      <>
                        <div className={styles.menuDivider} />

                        {onOpenUserManagement && (
                          <button
                            className={styles.menuButton}
                            onClick={handleUserManagement}
                          >
                            <Users className="w-4 h-4" />
                            User Management
                          </button>
                        )}

                        {onOpenTreatyManagement && (
                          <button
                            className={styles.menuButton}
                            onClick={handleTreatyManagement}
                          >
                            <Upload className="w-4 h-4" />
                            Upload Treaty
                          </button>
                        )}
                      </>
                    )}

                    <div className={styles.menuDivider} />
                    <button
                      className={styles.logoutButton}
                      onClick={handleLogout}
                    >
                      <LogOut className="w-4 h-4" />
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ✅ Change Password Modal */}
      {showChangePassword && (
        <ChangePassword onClose={() => setShowChangePassword(false)} />
      )}
    </>
  );
};

export default Header;