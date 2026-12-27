package com.example.datatracker

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import com.example.datatracker.ui.DataUsageScreen
import com.example.datatracker.ui.DataUsageViewModel
import com.example.datatracker.ui.theme.DataTrackerTheme

class MainActivity : ComponentActivity() {

    private val viewModel: DataUsageViewModel by viewModels {
        DataUsageViewModel.Factory(
            (application as DataTrackerApplication).repository
        )
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            DataTrackerTheme {
                DataUsageScreen(viewModel = viewModel)
            }
        }
    }
}
