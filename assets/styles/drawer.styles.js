// styles/home.styles.js
import { StyleSheet } from "react-native";
import { COLORS } from "../../constants/colors";

export const styles = StyleSheet.create({
container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  tabcontainer: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
 header: {
    backgroundColor: COLORS.background,
    padding: 20,
    alignItems: 'center',
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.text, // darker blue background
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  avatarText: {
    color: '#fff',
    fontSize: 36,
    fontWeight: 'bold',
  },
  username: {
    color: "#4A3428",
    fontSize: 18,
    fontWeight: 'bold',
  },
  email: {
    color: '#e0e0e0',
    fontSize: 14,
  },
});