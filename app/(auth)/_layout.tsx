import { Stack } from "expo-router";
import React from "react";
import { StatusBar } from "expo-status-bar";

const AuthLayout = () => {
    return (
        <>
            <Stack>
                <Stack.Screen
                    name="signin"
                    options={{
                        headerShown: false,
                    }}
                />
                <Stack.Screen
                    name="signup"
                    options={{
                        headerShown: false,
                    }}
                />
                <Stack.Screen
                    name="cbs"
                    options={{
                        headerShown: false,
                    }}
                />
            </Stack>
            {/* <StatusBar style={"dark"} /> */}
        </>
    );
};

export default AuthLayout;
