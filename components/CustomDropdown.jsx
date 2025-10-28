import React, { FC, useState, useRef, useEffect } from 'react'; // 👈 Import useEffect
import { StyleSheet, Text, TouchableOpacity, Modal, View, FlatList, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/colors';

const SCREEN_WIDTH = Dimensions.get('window').width;
const SCREEN_HEIGHT = Dimensions.get('window').height;
const MAX_DROPDOWN_HEIGHT = 200; 

const CustomDropdown = (props) => {
    // 1. Destructure selectedValue from props
    const { data, label, onSelect, width, selectedValue } = props; 
    const DropdownButton = useRef(null);
    const [visible, setVisible] = useState(false);
    
    // 2. Initialize internal state with the external prop
    const [selected, setSelected] = useState(selectedValue);
    
    // Position States
    const [dropdownTop, setDropdownTop] = useState(0); 
    const [dropdownX, setDropdownX] = useState({});
    const [dropdownDirection, setDropdownDirection] = useState('bottom'); 

    // ✅ FIX: Use useEffect to synchronize internal 'selected' state with external 'selectedValue' prop
    // This runs whenever the parent component updates the prop (e.g., setting it to null for clearing)
    useEffect(() => {
        setSelected(selectedValue);
    }, [selectedValue]);

    // --- Core Logic ---

    const openDropdown = () => {
        // Measure the button: _w=width, h=height, _px=page X (left edge), py=page Y (top edge)
        DropdownButton.current.measure((_fx, _fy, buttonWidth, buttonHeight, buttonX, buttonY) => {

            // ================== VERTICAL POSITION LOGIC ==================
            const spaceBelow = SCREEN_HEIGHT - (buttonY + buttonHeight);
            let newTop;
            let newDirection;

            if (spaceBelow >= MAX_DROPDOWN_HEIGHT || spaceBelow >= buttonY) {
                // Open DOWN
                newTop = buttonY + buttonHeight;
                newDirection = 'bottom';
            } else {
                // Open UP
                newTop = buttonY - MAX_DROPDOWN_HEIGHT;
                newDirection = 'top';
            }
            setDropdownTop(newTop);
            setDropdownDirection(newDirection);

            // ================== HORIZONTAL POSITION LOGIC ==================
            let newX = {};
            // Determine if the button's center is in the left half of the screen
            if (buttonX + (buttonWidth / 2) < SCREEN_WIDTH / 2) {
                // Align LEFT: Dropdown's left edge matches button's left edge
                newX = { left: buttonX };
            } else {
                // Align RIGHT: Dropdown's right edge matches button's right edge
                const dropdownWidth = width || buttonWidth;
                newX = { left: buttonX + buttonWidth - dropdownWidth }; 
            }
            setDropdownX(newX);
            
            setVisible(true);
        });
    };

    // 2. Toggle the visibility
    const toggleDropdown = () => {
        visible ? setVisible(false) : openDropdown();
    };

    // 3. Handle item selection
    const onItemPress = (item) => {
        // Update internal state
        setSelected(item);
        // Notify parent state
        onSelect(item);
        setVisible(false);
    };
    
    // --- Render Functions ---

    const renderItem = ({ item }) => (
        <TouchableOpacity style={styles.item} onPress={() => onItemPress(item)}>
            <Text style={styles.itemText}>{item.label}</Text>
        </TouchableOpacity>
    );

    const renderDropdown = () => {
        const dropdownWidth = width || '100%';
        
        // Combine all dynamic styles (vertical, horizontal, width)
        const dynamicStyles = [
            styles.dropdown, 
            { top: dropdownTop }, 
            { width: dropdownWidth }, 
            dropdownX,
        ];
        
        return (
            <Modal visible={visible} transparent animationType="none">
                <TouchableOpacity style={styles.overlay} onPress={() => setVisible(false)}>
                    <View style={dynamicStyles}>
                        <FlatList
                            data={data}
                            renderItem={renderItem}
                            keyExtractor={(item, index) => index.toString()}
                            inverted={dropdownDirection === 'top'} 
                        />
                    </View>
                </TouchableOpacity>
            </Modal>
        );
    };

    return (
        <TouchableOpacity
            ref={DropdownButton}
            style={[styles.button, {width: width || '100%'}]}
            onPress={toggleDropdown}
            activeOpacity={0.8}
        >
            {renderDropdown()}
            
            {/* Display the synchronized 'selected' state or the placeholder 'label' */}
            <Text style={styles.buttonText} numberOfLines={1}>
                {(selected && selected.label) || label}
            </Text>
            
            <Ionicons name={visible ? 'chevron-up' : 'chevron-down'} size={20} color="#000" />
        </TouchableOpacity>
    );
};

// --- Styles (Unchanged) ---

const styles = StyleSheet.create({
    button: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#ffffff',
        height: 50,
        paddingHorizontal: 10,
        borderRadius: 8,
        zIndex: 1,
        borderColor: COLORS.border || '#ccc',
        borderWidth: 1,
    },
    buttonText: {
        flex: 1,
        textAlign: 'left',
        color: '#0c0b0bff',
        fontSize: 18,
    },
    overlay: {
        width: '100%',
        height: '100%',
    },
    dropdown: {
        position: 'absolute',
        backgroundColor: '#fff',
        maxHeight: MAX_DROPDOWN_HEIGHT,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
        elevation: 10,
        borderRadius: 8,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: COLORS.backgroundColor || '#eee',
    },
    item: {
        paddingHorizontal: 10,
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#f1f1f1',
    },
    itemText: {
        fontSize: 16,
        color: '#0b0a0aff',
    }
});

export default CustomDropdown;